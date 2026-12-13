const blackNotes = [false, true, false, true, false, false, true, false, true, false, true, false];
let whites = 0;
export const pianoKeys = Array.from({ length: 88 }, (_, i) => {
  const pitch = i + 21;
  const black = blackNotes[pitch % 12];
  return { pitch, black, center: black ? whites : whites++ + 0.5 };
});
export const whiteKeyCount = whites;
