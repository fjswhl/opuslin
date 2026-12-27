import { sheetLayouts } from './sheetLayout';
import { t, LocalizedError } from '../i18n';
import type { ImportedScoreData } from './scoreImport';

export function importedSheetLoader(
  imported: Pick<
    ImportedScoreData,
    'midiFile' | 'musicXmlText' | 'measureOrder' | 'title' | 'composer'
  >,
) {
  return sheetLayouts(async (compact) => {
    let xml = imported.musicXmlText;
    if (imported.midiFile) {
      const [{ convertMidiToMusicXml }, bytes] = await Promise.all([
        import('./midiToMusicXml'),
        imported.midiFile.arrayBuffer(),
      ]);
      xml = convertMidiToMusicXml(bytes, {
        title: imported.title,
        creator: imported.composer === t('MIDI 导入') ? '' : imported.composer,
        muteChannels: [9], // The piano playback path also excludes percussion.
      });
    }
    if (!xml) throw new LocalizedError('缺少可排版的乐谱数据');
    const { renderMusicXmlToSvgPages } = await import('./musicXmlSheet');
    return renderMusicXmlToSvgPages(xml, imported.measureOrder, compact);
  });
}
