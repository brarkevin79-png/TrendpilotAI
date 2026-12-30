import { NextResponse } from 'next/server';
import { z } from 'zod';
import { openai } from '@/lib/openai';
const schema=z.object({topic:z.string().trim().min(3).max(180),niche:z.string().trim().min(2).max(60),duration:z.number().int().min(15).max(90)});
export async function POST(req:Request){
 try{
  const parsed=schema.safeParse(await req.json());
  if(!parsed.success)return NextResponse.json({error:'Enter a topic, niche and valid duration.'},{status:400});
  if(!openai)return NextResponse.json({error:'AI is not configured yet. Add OPENAI_API_KEY to .env.local and restart the dev server.'},{status:503});
  const {topic,niche,duration}=parsed.data;
  const response=await openai.chat.completions.create({model:'gpt-4o-mini',temperature:0.8,response_format:{type:'json_object'},messages:[
   {role:'system',content:'You are a short-form video strategist. Return valid JSON with keys title, script, caption, hashtags. Write an engaging but accurate video draft. Do not promise virality or invent facts. Include a hook, concise body and CTA in the script.'},
   {role:'user',content:`Create a ${duration}-second short-form video script about ${topic} for the ${niche} niche. Return title, script, caption, and hashtags as a JSON object. `}
  ]});
  const raw=response.choices[0]?.message?.content;
  if(!raw)throw new Error('The AI returned an empty response.');
  return NextResponse.json(JSON.parse(raw));
 }catch(error){console.error('script generation failed',error);return NextResponse.json({error:error instanceof Error?error.message:'Unexpected server error.'},{status:500});}
}
