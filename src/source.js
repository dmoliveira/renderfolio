// Some submissions contain the complete input as base64. Store its bytes only
// once, then reconstruct the original text exactly before hashing or playback.
export function sourceText(record, dataURL) {
  if (typeof record === "string") return record;
  if (
    !Array.isArray(record?.assetBase64Parts) ||
    record.assetBase64Parts.length < 2 ||
    record.assetBase64Parts.some((part) => typeof part !== "string") ||
    !dataURL?.includes(";base64,")
  )
    throw Error("Missing or invalid source data");
  return record.assetBase64Parts.join(dataURL.slice(dataURL.indexOf(",") + 1));
}
