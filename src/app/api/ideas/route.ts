import { NextResponse } from 'next/server';
// Starter endpoint: returns clearly labelled sample opportunities until a trend data source is connected.
export async function GET(){return NextResponse.json({source:'demo',notice:'Connect a trend data provider before treating these as current trends.',ideas:[{topic:'AI workflows for solo creators',niche:'Technology',score:94},{topic:'Low-cost weekend travel',niche:'Lifestyle',score:86},{topic:'Behind-the-scenes small business',niche:'Business',score:79}]});}
