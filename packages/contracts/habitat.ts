// Reviewed transcription in source order. Two distinct swatches share one caption.
// Never apply these labels to other renderings or use colours to classify observations.
const legend2025 =
  "e6192f4f053c3cbe7cd83e9ea26dfde47d36d93f7de541ab4e8f502768ac9f98.png";
const labels = [
  "Infralittoral coarse sediment",
  "Infralittoral mixed sediment",
  "Infralittoral mud",
  "Infralittoral mud or Infralittoral sand",
  "Infralittoral rock and biogenic reef",
  "Infralittoral sand",
  "Circalittoral coarse sediment",
  "Circalittoral mixed sediment",
  "Circalittoral mud",
  "Circalittoral rock and biogenic reef",
  "Circalittoral sand",
  "Offshore circalittoral coarse sediment",
  "Offshore circalittoral mixed sediment",
  "Offshore circalittoral mud",
  "Offshore circalittoral mud or Offshore circalittoral sand",
  "Offshore circalittoral rock and biogenic reef",
  "Offshore circalittoral sand",
  "Circalittoral mud or Offshore circalittoral mud",
  "Circalittoral mud or Circalittoral sand",
  "Upper bathyal sediment",
  "Upper bathyal sediment or Lower bathyal sediment",
  "Upper bathyal rock and biogenic reef",
  "Upper bathyal sediment or Upper bathyal rock and biogenic reef",
  "Lower bathyal sediment",
  "Lower bathyal rock and biogenic reef",
  "Lower bathyal sediment or Lower bathyal rock and biogenic reef",
  "Upper bathyal sediment or Lower bathyal sediment",
  "Upper bathyal rock and biogenic reef or Lower bathyal rock and biogenic reef",
  "Abyssal",
  "Not applicable",
].map((label, index) => ({ label, top: index * 20 + 3 }));
export function habitatKey(file: string, query = "") {
  if (file !== legend2025) return null;
  const words = query.trim().toLowerCase().split(/\s+/);
  return labels.filter(({ label }) =>
    words.every((word) => label.toLowerCase().includes(word)),
  );
}
