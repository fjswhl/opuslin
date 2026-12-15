/** Unified file format dispatcher */
export function isDirectScoreFile(fileName: string): boolean {
  return /\.(mid|midi|musicxml|xml|mxl)$/i.test(fileName);
}

// Keep the MusicXML and MIDI parsers out of the initial listening bundle.
export async function parseDirectScoreFile(file: File) {
  return (await import('./scoreImport')).parseDirectScoreFile(file);
}
