import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const SUPPORTED_PROVIDERS = ['fashn', 'fal', 'replicate', 'custom'];

export function getTryonStatus() {
  const provider = env.tryon.provider;
  const hasKey = Boolean(env.tryon.apiKey);
  const hasUrl = Boolean(env.tryon.apiUrl);

  let configured = false;
  if (provider === 'fashn' || provider === 'fal') {
    configured = hasKey;
  } else if (provider === 'replicate') {
    configured = hasKey && Boolean(env.tryon.modelVersion);
  } else if (provider === 'custom') {
    configured = hasUrl;
  }

  return {
    configured,
    provider: configured ? provider : 'none',
    availableProviders: SUPPORTED_PROVIDERS,
    supportedFormats: ['JPG', 'JPEG', 'PNG'],
    maxFileSizeMb: Math.round(env.uploadMaxBytes / (1024 * 1024)),
    message: configured
      ? `Connected to virtual try-on provider: ${provider.toUpperCase()}.`
      : 'No live Virtual Try-On AI provider is configured yet. EcoStyle AI does NOT fake try-on results with image overlays.',
    setupGuide: [
      'Choose a real image-based virtual try-on API: FASHN.ai (`fashn`), fal.ai IDM-VTON (`fal`), Replicate IDM-VTON (`replicate`), or your own HTTP service (`custom`).',
      'Set `TRYON_PROVIDER` and `TRYON_API_KEY` (plus `TRYON_MODEL_VERSION` for Replicate or `TRYON_API_URL` for Custom) in `backend/.env`.',
      'Restart the Express backend. Customer photos are processed in-memory and never stored on disk unless the user explicitly clicks Save Result.'
    ]
  };
}

function bufferToDataUrl(buffer, format) {
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

function mapCategoryForProvider(tryonCategory) {
  if (tryonCategory === 'bottoms') return 'bottoms';
  if (tryonCategory === 'one-pieces') return 'one-pieces';
  return 'tops';
}

async function callFashnProvider({ personDataUrl, garmentUrl, category }) {
  const baseUrl = env.tryon.apiUrl || 'https://api.fashn.ai/v1';
  const startRes = await fetch(`${baseUrl}/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.tryon.apiKey}`
    },
    body: JSON.stringify({
      model_image: personDataUrl,
      garment_image: garmentUrl,
      category: mapCategoryForProvider(category)
    })
  });

  if (!startRes.ok) {
    const errText = await startRes.text();
    throw new AppError(`FASHN provider error (${startRes.status}): ${errText.slice(0, 200)}`, 502, 'TRYON_PROVIDER_ERROR');
  }

  const startData = await startRes.json();
  const predictionId = startData.id;
  if (!predictionId) {
    throw new AppError('FASHN provider did not return a prediction ID.', 502, 'TRYON_PROVIDER_ERROR');
  }

  // Poll up to 45 seconds
  for (let i = 0; i < 15; i += 1) {
    await new Promise((r) => setTimeout(r, 3000));
    const pollRes = await fetch(`${baseUrl}/status/${predictionId}`, {
      headers: { Authorization: `Bearer ${env.tryon.apiKey}` }
    });
    const pollData = await pollRes.json();
    if (pollData.status === 'completed' && pollData.output?.[0]) {
      return { imageUrl: pollData.output[0], provider: 'fashn' };
    }
    if (pollData.status === 'failed') {
      throw new AppError(pollData.error?.message || 'Virtual try-on generation failed.', 502, 'TRYON_FAILED');
    }
  }
  throw new AppError('Virtual try-on request timed out. Please try again.', 504, 'TRYON_TIMEOUT');
}

async function callFalProvider({ personDataUrl, garmentUrl, category }) {
  const endpoint = env.tryon.apiUrl || 'https://fal.run/fal-ai/fashn/tryon';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Key ${env.tryon.apiKey}`
    },
    body: JSON.stringify({
      model_image: personDataUrl,
      garment_image: garmentUrl,
      category: mapCategoryForProvider(category)
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new AppError(`fal.ai provider error (${res.status}): ${errText.slice(0, 200)}`, 502, 'TRYON_PROVIDER_ERROR');
  }
  const data = await res.json();
  const imageUrl = data?.images?.[0]?.url || data?.image?.url || data?.output;
  if (!imageUrl) {
    throw new AppError('fal.ai did not return an output image URL.', 502, 'TRYON_PROVIDER_ERROR');
  }
  return { imageUrl, provider: 'fal' };
}

async function callReplicateProvider({ personDataUrl, garmentUrl, category, productName }) {
  const res = await fetch('https://api.replicate.com/v1/predictions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.tryon.apiKey}`,
      Prefer: 'wait=55'
    },
    body: JSON.stringify({
      version: env.tryon.modelVersion,
      input: {
        human_img: personDataUrl,
        garm_img: garmentUrl,
        garment_des: productName || 'fashion garment',
        category: category === 'bottoms' ? 'lower_body' : category === 'one-pieces' ? 'dresses' : 'upper_body'
      }
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new AppError(`Replicate provider error (${res.status}): ${errText.slice(0, 200)}`, 502, 'TRYON_PROVIDER_ERROR');
  }
  const data = await res.json();
  const outputUrl = Array.isArray(data.output) ? data.output[0] : data.output;
  if (outputUrl) {
    return { imageUrl: outputUrl, provider: 'replicate' };
  }
  throw new AppError('Replicate prediction did not complete in time.', 504, 'TRYON_TIMEOUT');
}

async function callCustomProvider({ personDataUrl, garmentUrl, category, productName }) {
  const headers = { 'Content-Type': 'application/json' };
  if (env.tryon.apiKey) headers.Authorization = `Bearer ${env.tryon.apiKey}`;
  const res = await fetch(env.tryon.apiUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      personImage: personDataUrl,
      garmentImage: garmentUrl,
      category: mapCategoryForProvider(category),
      garmentDescription: productName
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new AppError(`Custom try-on service error (${res.status}): ${errText.slice(0, 200)}`, 502, 'TRYON_PROVIDER_ERROR');
  }
  const data = await res.json();
  const imageUrl = data.resultImageUrl || data.imageUrl || data.output;
  if (!imageUrl) {
    throw new AppError('Custom try-on service did not return a result image.', 502, 'TRYON_PROVIDER_ERROR');
  }
  return { imageUrl, provider: 'custom' };
}

export async function generateVirtualTryOn({ personBuffer, imageFormat, garmentUrl, category, productName }) {
  const status = getTryonStatus();
  if (!status.configured) {
    throw new AppError(
      'Virtual Try-On AI API is not configured on this server. Add TRYON_PROVIDER and TRYON_API_KEY in backend/.env to enable real AI garment rendering.',
      503,
      'TRYON_NOT_CONFIGURED',
      { setupGuide: status.setupGuide }
    );
  }

  const personDataUrl = bufferToDataUrl(personBuffer, imageFormat);

  switch (status.provider) {
    case 'fashn':
      return callFashnProvider({ personDataUrl, garmentUrl, category });
    case 'fal':
      return callFalProvider({ personDataUrl, garmentUrl, category });
    case 'replicate':
      return callReplicateProvider({ personDataUrl, garmentUrl, category, productName });
    case 'custom':
      return callCustomProvider({ personDataUrl, garmentUrl, category, productName });
    default:
      throw new AppError('Unsupported TRYON_PROVIDER configured.', 500, 'INVALID_TRYON_PROVIDER');
  }
}
