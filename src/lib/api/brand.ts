import { authGet, authRequest } from './client';

type Settings = {
  identity?: {
    brand_name?: string;
    tagline?: string;
    target_audience?: string;
  };
  visual?: { style?: string; colors?: string[] };
  communication?: {
    voice?: string;
    tone?: string;
    primary_language?: string;
    writing_style?: string;
  };
  marketing?: { campaign_direction?: string };
};
type Profile = { brand_configuration_version: number; settings: Settings };

const url = (id: string) =>
  `/api/v1/businesses/${encodeURIComponent(id)}/brand-profile`;
const cap = (v?: string) => (v ? v.charAt(0).toUpperCase() + v.slice(1) : '');

export async function loadBrand(businessId: string) {
  const p = await authGet<Profile>(url(businessId));
  const s = p.settings ?? {};
  const values: Record<string, string> = {
    'Brand name': s.identity?.brand_name ?? '',
    Tagline: s.identity?.tagline ?? '',
    'Who you serve?': s.identity?.target_audience ?? '',
    'Describe your visual style': s.visual?.style ?? '',
    palette: Array.isArray(s.visual?.colors) ? s.visual.colors.join(',') : '',
    Voice: cap(s.communication?.voice),
    Language: cap(s.communication?.primary_language),
    Tone: s.communication?.tone ?? '',
    'Writing style': s.communication?.writing_style ?? '',
    'Campaign focus': s.marketing?.campaign_direction ?? '',
  };
  return {
    version: p.brand_configuration_version,
    values: Object.fromEntries(Object.entries(values).filter(([, v]) => v)),
  };
}

export async function saveBrand(
  businessId: string,
  version: number,
  b: Record<string, string>,
) {
  const clean = <T extends Record<string, string | undefined>>(o: T) =>
    Object.fromEntries(
      Object.entries(o).filter(([, v]) => typeof v === 'string' && v.trim()),
    );
  const colors = (b.palette ?? '')
    .split(',')
    .map(c => c.trim().toUpperCase())
    .filter(c => /^#[0-9A-F]{6}$/.test(c));
  const visual: { style?: string; colors?: string[] } = {
    ...clean({ style: b['Describe your visual style'] }),
    ...(colors.length ? { colors } : {}),
  };
  const changes = {
    identity: clean({
      brand_name: b['Brand name'],
      tagline: b.Tagline,
      target_audience: b['Who you serve?'],
    }),
    visual,
    communication: clean({
      voice: b.Voice,
      tone: b.Tone,
      primary_language: b.Language,
      writing_style: b['Writing style'],
    }),
    marketing: clean({ campaign_direction: b['Campaign focus'] }),
  };
  return authRequest<Profile>(url(businessId), {
    method: 'PUT',
    body: JSON.stringify({ expected_version: version, changes }),
  });
}
