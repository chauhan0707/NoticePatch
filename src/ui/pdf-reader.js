import {getDocument, GlobalWorkerOptions} from '../../vendor/build/pdf.mjs';

GlobalWorkerOptions.workerSrc = new URL('../../vendor/build/pdf.worker.mjs',import.meta.url).href;

// PDF.js may also post its own protocol messages on the worker global.
self.onmessage = async ({data:file,ports:[reply]}) => {
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    if (String.fromCharCode(...data.slice(0,5)) !== '%PDF-') throw Error();
    const task = getDocument({data,stopAtErrors:true,disableFontFace:true,
      useWorkerFetch:false,isEvalSupported:false,enableXfa:false,useWasm:false});
    task.onPassword = () => reply.postMessage({error:'Encrypted PDF. Use manual entry.'});
    const pdf = await task.promise;
    if (pdf.numPages > 80) return reply.postMessage({error:'Over 80 pages. Use manual entry.'});
    const pages = [];
    let length = 0;
    for (let n=1; n<=pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      const text = content.items.map(item=>item.str).join(' ').replace(/\s+/gu,' ').trim();
      length += text.length;
      if (length > 800000) return reply.postMessage({error:'Too much text. Use manual entry.'});
      pages.push(text);
      page.cleanup();
    }
    if (!pages.some(Boolean)) return reply.postMessage({error:'No readable text. Scans need manual entry.'});
    reply.postMessage({pages});
  } catch {
    reply.postMessage({error:'Unreadable PDF. Try manual entry.'});
  }
};
