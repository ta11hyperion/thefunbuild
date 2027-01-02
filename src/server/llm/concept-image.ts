import { openAiClient, toFile } from './openai';
import { credentialFor } from './routing';

export type ConceptImageReference = { bytes: Buffer; mime: string };
export async function generateConceptImage(provider: 'openai'|'google', prompt: string, reference?:ConceptImageReference, additional:ConceptImageReference[]=[]): Promise<{ bytes: Buffer; mime: string; model: string }> {
  const references=[...(reference?[reference]:[]),...additional];
  if(references.length>3||references.some(r=>!r.bytes.length||r.bytes.length>25*1024*1024||!['image/png','image/jpeg','image/webp'].includes(r.mime)))throw new Error('Unsupported reference image.');
  if(provider==='openai') {
    const model=process.env.TFB_CONCEPT_OPENAI_IMAGE_MODEL || 'gpt-image-2.6-flare';
    const client=openAiClient({timeoutMs:180_000,maxRetries:0});
    const options={model,prompt,n:1,quality:'medium' as const,size:'1536x1024' as const,output_format:'png' as const};
    const files=await Promise.all(references.map((r,i)=>toFile(r.bytes,(i?'reference-'+i:'reference')+'.'+(r.mime==='image/jpeg'?'jpg':r.mime.split('/')[1]),{type:r.mime})));
    const result=files.length?await client.images.edit({...options,image:files.length===1?files[0]!:files}):await client.images.generate(options);
    const data=result.data?.[0]?.b64_json;
    if(!data) throw new Error('OpenAI returned no image.');
    return {bytes:Buffer.from(data,'base64'),mime:'image/png',model};
  }
  const model=process.env.TFB_CONCEPT_GOOGLE_IMAGE_MODEL || 'gemini-3.1-flash-image';
  if(!/^[a-zA-Z0-9.-]+$/.test(model)) throw new Error('Invalid Google image model configuration.');
  const parts=[{text:prompt},...references.map(r=>({inlineData:{mimeType:r.mime,data:r.bytes.toString('base64')}}))];
  const result=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':credentialFor('google')},body:JSON.stringify({contents:[{parts}],generationConfig:{responseModalities:['TEXT','IMAGE'],imageConfig:{aspectRatio:'3:2'}}}),signal:AbortSignal.timeout(180_000)});
  if(!result.ok) throw Object.assign(new Error('Google image generation failed.'),{status:result.status});
  const data=await result.json() as {candidates?:{content?:{parts?:{inlineData?:{mimeType:string;data:string}}[]}}[]};
  const image=data.candidates?.flatMap(c=>c.content?.parts??[]).find(p=>p.inlineData?.mimeType?.startsWith('image/'))?.inlineData;
  if(!image || !['image/png','image/jpeg','image/webp'].includes(image.mimeType)) throw new Error('Google returned no supported image.');
  return {bytes:Buffer.from(image.data,'base64'),mime:image.mimeType,model};
}
