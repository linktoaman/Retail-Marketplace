const palettes = new Map([
  ['alder', ['#e4ebdf', '#aac5ad', '#547764']],
  ['meridian', ['#ede4d5', '#e1bd8e', '#94624c']],
  ['northline', ['#e1e8eb', '#adc5d5', '#596d91']],
  ['alder-go', ['#ebebd8', '#cfcb87', '#6f7c58']],
  ['meridian-flex', ['#f0e4de', '#dbada0', '#946681']],
  ['northline-arc', ['#e9e5ed', '#c2b7d8', '#695985']],
]);

export default function ProductArt({ product, decorative = false }) {
  const [background, light, shade] = palettes.get(product.id) ?? palettes.get('alder');

  return (
    <svg
      className="product-art"
      viewBox="0 0 320 200"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `Illustration of ${product.name}`}
      aria-hidden={decorative || undefined}
    >
      <rect width="320" height="200" fill={background} />
      <ellipse cx="160" cy="163" rx="121" ry="11" fill={shade} opacity="0.2" />
      <rect x="71" y="34" width="178" height="117" rx="7" fill="#263830" />
      <rect x="78" y="41" width="164" height="103" rx="3" fill={light} />
      <circle cx="198" cy="75" r="19" fill="#fffdf7" opacity="0.8" />
      <path d="M78 124 Q115 70 154 103 T242 98 V144 H78Z" fill={shade} opacity="0.65" />
      <path d="M78 134 Q125 148 165 119 T242 114 V144 H78Z" fill={shade} />
      <path d="M71 149 H249 L277 158 Q274 165 265 165 H55 Q46 165 43 158Z" fill="#40554b" />
      <path d="M140 153 H180 L176 157 H144Z" fill="#aab7a9" />
    </svg>
  );
}
