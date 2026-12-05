type FrameKey={slot:number|null;fingerprint:string};
export type DuplicateResult='new'|'same-slot'|'other-shot';

/** Deliberately exact only. It does not infer scene similarity or camera angle. */
export function classifyCaptureDuplicate(shots:readonly FrameKey[],slot:number|null,fingerprint:string):DuplicateResult{
 const matching=shots.filter(shot=>shot.fingerprint===fingerprint);
 if(matching.length===0)return 'new';
 if(slot!==null&&matching.every(shot=>shot.slot===slot))return 'same-slot';
 return 'other-shot';
}

/** Hash normalized JPEG bytes locally; this value is never exported. */
export async function fingerprintCaptureJpeg(blob:Blob):Promise<string>{
 const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
