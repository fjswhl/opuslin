async ([score, data, testTicks]) => {
  const {parseDirectScoreFile} = await import('/src/engine/scoreImport.ts')
  const {renderMusicXmlToSvgPages} = await import('/src/engine/musicXmlSheet.ts')
  const {useStudioStore: store} = await import('/src/store/useStudioStore.ts')
  const {pianoPlayer: piano} = await import('/src/engine/instances.ts')
  const file = new File([Uint8Array.from(atob(data), c => c.charCodeAt(0))], score + '.mxl')
  const r = await parseDirectScoreFile(file)
  const bars = [], marks = []
  for (const compact of [false, true]) {
    const pages = await renderMusicXmlToSvgPages(r.musicXmlText, r.measureOrder, compact)
    if (!compact) window.displayPage = i => {
      document.body.innerHTML = pages[i]
      document.body.firstElementChild.style.cssText = 'display:block;width:1330px;height:auto'
    }
    const docs = pages.map(svg => {
      if (/NaN|Infinity/.test(svg)) throw new Error('Invalid engraving')
      return new DOMParser().parseFromString(svg, 'image/svg+xml')
    })
    bars.push(docs.map(d => [...new Set(
      [...d.querySelectorAll('.vf-measure[id^="osmd-m"]')].map(e => 1 + Number(e.id.match(/osmd-m(\d+)-/)[1]))
    )]))
    marks.push(docs.map(d => d.querySelectorAll('.vf-pedalmarking').length))
  }
  if (!piano.ready) await piano.loadPreset('abbey_preview')
  const context = piano.audioContext()
  await context.resume()
  if (!piano.sympNode || context.state !== 'running' || piano.activeEngine !== 'preview')
    throw new Error('Piano playback graph unavailable')
  const analyser = context.createAnalyser()
  piano.dryBus.connect(analyser)
  store.setState({pianoLoading:true})
  store.getState().openPerformanceMidi(r.midi, r.title, 'Original score', undefined, {
    isTranscribed:true, autoShowSheet:true,
    piece:{id:'pdmx_' + score, source:file, scoreMidi:r.midi, midiNotation:false,
      rawAnnotations:r.rawAnnotations, ornaments:r.ornaments, performanceMarks:r.performanceMarks}
  })
  const s = store.getState()
  if (s.activeTrack !== 'final_restored' || piano.notes !== s.takes[0].restoredNotes)
    throw new Error('Unexpected playback track')
  const cc = s.scoreMidi.tracks.flatMap(t =>
    (t.controlChanges[64] ?? []).map(c => [c.ticks, Math.round(c.value * 127)]))
  const us = sec => Math.round(sec * 1e6)
  const notes = piano.notes.map(n => [n.p, us(n.s), us(n.keyDuration ?? n.d), us(n.d)])
  const peaks = [], samples = new Float32Array(analyser.fftSize)
  for (const tick of testTicks) {
    const target = r.midi.header.ticksToSeconds(tick)
    await piano.play(target - .14)
    let peak = 0
    for (let i = 0; i < 90 && piano.getCurrentTime() < target + .34; i++) {
      await new Promise(resolve => setTimeout(resolve, 16))
      analyser.getFloatTimeDomainData(samples)
      peak = Math.max(peak, ...samples.map(Math.abs))
    }
    if (!piano.isPlaying || piano.getCurrentTime() < target)
      throw new Error('Playback stopped before tick ' + tick)
    piano.stop(true)
    peaks.push(+peak.toFixed(4))
  }
  piano.dryBus.disconnect(analyser)
  window.exportMidi = () => s.downloadMidi()
  return {bars, marks, cc, notes, peaks, seconds:+s.scoreDuration.toFixed(6), route:r.measureOrder.map(i => i + 1)}
}
