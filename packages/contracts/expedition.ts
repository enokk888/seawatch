import { z } from "zod";

// Curated page references. Never infer frame times or a track from row order.
const sequence = z
  .object({
    subject: z.string().min(1),
    page: z.int().positive(),
    approximateClock: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    approximateDepthM: z.number().positive(),
  })
  .strict();
const report = z
  .object({
    cruise: z.string(),
    dive: z.string(),
    date: z.iso.date(),
    title: z.string(),
    authors: z.string(),
    published: z.iso.date(),
    url: z.url({ protocol: /^https$/ }),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    rights: z.literal("unverified"),
    sequences: z.array(sequence).nonempty(),
  })
  .strict();

export const caladu = report.parse({
  cruise: "CALADU_2021",
  dive: "PL190-05",
  date: "2021-07-15",
  title:
    "Séquences vidéo du canyon Lacaze-Duthiers (Méditerranée) pour le Musée-Aquarium de Banyuls-sur-mer",
  authors: "Marie-Claire Fabri & Marie Morineaux",
  published: "2023-05-17",
  url: "https://archimer.ifremer.fr/doc/00837/94941/102542.pdf",
  sha256: "11d6bcb41869f765ee5fa512dbe3174f6e5501cceda8733f72f64fdc45cef9e9",
  rights: "unverified",
  sequences: [
    {
      subject: "Cold-water coral colony",
      page: 13,
      approximateClock: "10:30",
      approximateDepthM: 500,
    },
    {
      subject: "Pink spiny lobster",
      page: 12,
      approximateClock: "12:10",
      approximateDepthM: 280,
    },
  ],
});
