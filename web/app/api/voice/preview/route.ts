import { NextResponse } from "next/server";
import { getVoiceTuning } from "@/lib/voiceEngine";
export async function POST(req: Request) {
  const endpoint = process.env.KOKORO_ENDPOINT;
  if (!endpoint) return NextResponse.json({ configured:false, note:"Kokoro worker not set. Browser voice preview is used instead." }, { status:501 });
  let voiceSlug="calm"; try{const b=await req.json(); if(typeof b?.voiceSlug==="string") voiceSlug=b.voiceSlug.slice(0,40)}catch{}
  try{
    const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:getVoiceTuning(voiceSlug).sampleLine,voice:voiceSlug,preview:true}),signal:AbortSignal.timeout(20000)});
    if(!res.ok) throw new Error(String(res.status));
    const data=await res.json() as {audioUrl?:unknown;audioBase64?:unknown;mimeType?:unknown};
    const audioUrl=typeof data.audioUrl==="string"?data.audioUrl:typeof data.audioBase64==="string"?`data:${typeof data.mimeType==="string"?data.mimeType:"audio/wav"};base64,${data.audioBase64}`:undefined;
    if(!audioUrl) return NextResponse.json({configured:true,note:"Kokoro worker returned no audio."},{status:502});
    return NextResponse.json({configured:true,audioUrl});
  }catch{return NextResponse.json({configured:true,note:"Kokoro worker unreachable."},{status:502})}
}
