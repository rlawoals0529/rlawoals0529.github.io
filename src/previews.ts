// Small portfolio excerpts. Atlas formula/presets: atlas/research/SENSITIVITY_CONVERSION.md.
// Decoder excerpt supports only Base64/UTF-8 and JSON, not the full detector engine.
export function mountPreview(root: HTMLElement) {
  const result = root.querySelector<HTMLOutputElement>('[data-result]');
  if (!result) return;
  const field = (name: string) => root.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[data-field="' + name + '"]');
  const render = () => {
    result.dataset.error = 'false';
    try {
      if (root.dataset.preview === 'atlas') {
        const dpi = Number(field('dpi')?.value);
        const sensitivity = Number(field('sensitivity')?.value);
        const from = Number(field('from')?.value);
        const to = Number(field('to')?.value);
        if (!Number.isFinite(dpi) || dpi < 1 || dpi > 100000 || !Number.isFinite(sensitivity) || sensitivity < .001 || sensitivity > 1000)
          throw new Error('Enter a DPI from 1 to 100,000 and sensitivity from 0.001 to 1,000.');
        const cm = 360 * 2.54 / (dpi * sensitivity * from);
        const target = sensitivity * from / to;
        result.textContent = target.toFixed(4) + ' target sensitivity\n' + cm.toFixed(2) + ' cm per full turn';
      } else {
        const input = field('input')?.value ?? '';
        if (!input.trim()) { result.textContent = 'Enter a value to see its contents.'; return; }
        if (input.length > 4096) throw new Error('Keep the input within 4,096 characters.');
        if (field('mode')?.value === 'json') {
          try { result.textContent = JSON.stringify(JSON.parse(input), null, 2); }
          catch { throw new Error('This is not valid JSON. Check quotes, commas, and brackets.'); }
        } else {
          const normalized = input.trim().replace(/-/g, '+').replace(/_/g, '/');
          if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length % 4 === 1)
            throw new Error('This is not valid Base64 text.');
          try {
            const bytes = Uint8Array.from(atob(normalized), character => character.charCodeAt(0));
            result.textContent = new TextDecoder('utf-8', {fatal:true}).decode(bytes) || '(Empty decoded text)';
          } catch { throw new Error('The value is not valid Base64-encoded UTF-8 text. It may contain binary data.'); }
        }
      }
    } catch (error) {
      result.dataset.error = 'true';
      result.textContent = error instanceof Error ? error.message : 'Unable to read this value.';
    }
  };
  root.addEventListener('input', render);
  root.addEventListener('change', render);
  root.querySelector('.preview-example')?.addEventListener('click', () => {
    const input = field('input');
    if (input) input.value = field('mode')?.value === 'json' ? '{"project":"decoder","local":true}' : 'SGVsbG8sIHdvcmxkLg==';
    render();
  });
  render();
}
