"""Render the complete score through Opuslin in Chrome and restore the saved two-line view."""
from pathlib import Path
import json,hashlib,sys
from playwright.sync_api import sync_playwright
url,path,out=sys.argv[1:]
import zipfile
if path.endswith(".mxl"):
 with zipfile.ZipFile(path) as archive:
  xml=archive.read("score.musicxml")
else:
 xml=Path(path).read_bytes()
gardens="jardin-clair"in path
result=dict(sha256=hashlib.sha256(xml).hexdigest(),layouts=[])
with sync_playwright()as w:
 b=w.chromium.launch(channel="chrome")
 for width in [1440,390]:
  p=b.new_page(viewport={"width":width,"height":890},has_touch=width<500)
  p.goto(url,wait_until='domcontentloaded')
  z=p.evaluate("""async([xml,compact,gardens])=>{
    const split=gardens ? 56 : 37;
    const {parseDirectScoreFile}=await import('/src/engine/scoreImport.ts')
    const {renderMusicXmlToSvgPages}=await import('/src/engine/musicXmlSheet.ts')
    const {followTimeline,rowDrawings,readFollowScore,registerFollowScore}=await import('/src/engine/followScore.ts')
    const s=await parseDirectScoreFile(new File([xml],"spring.musicxml"))
    const pages=await renderMusicXmlToSvgPages(s.musicXmlText,s.measureOrder,compact);
    const doc=readFollowScore(pages)
    const timeline=followTimeline(doc,s.midi,[],s.durationSec)
    function layout(model){
      return model.rows.map((row,i)=>{
        const measures=model.measures.filter(m=>m.row===i)
        const ink=rowDrawings.get(row)||""
        const staves=(ink.match(/class="osmd-staffline\\b/g)||[]).length
        const first=measures[0].number, last=measures.at(-1).number
        if(staves!==(first<split?2:3)||first<split&&last>=split||!pages[row.page])throw Error([first,last,staves])
        return [row.page+1,first,last,staves]
      })
    }
    const saved=JSON.parse(JSON.stringify(doc)); registerFollowScore(pages.slice(),saved)
    const a=layout(doc), restored=layout(saved)
    if(JSON.stringify(a)!==JSON.stringify(restored))throw Error('Changed staff layout on restore')
    const headers=pages.filter(page=>page.includes('osmd-title')).length
    const order=timeline.map(t=>t.bar.number)
    const expected=gardens?Array.from({length:62},(_,i)=>i+1):Array.from({length:92},(_,i)=>i+1-(i<22?0:20))
    if(headers!==1 || doc.measures.length!==(gardens?62:72) || order.join()!==expected.join())throw Error([headers,doc.measures.length,order])
    for(const [i,m]of doc.measures.entries()){
      if(m.moment!==(gardens ? 0.75 : 1.5)*i||m.end!==(gardens ? 0.75 : 1.5)*(i+1)||m.anchors.some(p=>p.moment<m.moment||p.moment>m.end))throw Error('bad time '+i)
    }
    for(const [i,t] of timeline.entries()){
      if(t.start>=t.end || !t.cues.length)throw Error('bad playback time '+i)
    }
    const junctions=(gardens?[0,36,54,55,61]:[21,22,55,56,91]).map(i=>[i+1,order[i],a[timeline[i].bar.row][0],+timeline[i].start.toFixed(3)])
    return {width:innerWidth,compact,headers,pages:pages.length,rows:a,restored:true,played:order.length,junctions}
  }""",[xml.decode(),width<500,gardens])
  print(z);result['layouts'].append(z);p.close()
 b.close()
Path(out).write_text(json.dumps(result,indent=2)+'\n')
