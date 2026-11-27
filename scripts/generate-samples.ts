import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { sampleCatalog } from "../lib/samples";
import { generateSamplePdf, sha256 } from "./lib/sample-pdf";

async function main() {
  const outputDirectory = join(process.cwd(), "public", "samples");
  await mkdir(outputDirectory, { recursive: true });

  for (const sample of sampleCatalog) {
    const bytes = await generateSamplePdf(sample);
    const filePath = join(outputDirectory, sample.fileName);

    await writeFile(filePath, bytes);

    console.log(
      `${sample.fileName}  ${(bytes.byteLength / 1024).toFixed(1)} KB  sha256:${sha256(bytes).slice(0, 12)}`,
    );
  }

  console.log(`Generated ${sampleCatalog.length} samples in public/samples.`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Sample generation failed: ${message}`);
  process.exitCode = 1;
});
