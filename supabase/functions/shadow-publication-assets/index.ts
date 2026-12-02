import { createClient } from "npm:@supabase/supabase-js@2.119.0";
import { signCurrentShadowAssets, type AssetRow, type SignedAsset } from "./sign.ts";

const cors = {
 "Access-Control-Allow-Origin": "*",
 "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
 "Access-Control-Allow-Methods": "POST, OPTIONS",
 "Cache-Control": "no-store",
};
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const response = (body: unknown,status=200) => Response.json(body,{status,headers:cors});

Deno.serve(async req => {
 if (req.method === "OPTIONS") return new Response(null,{headers:cors});
 if (req.method !== "POST") return response({error:"Method not allowed"},405);
 const bearer=req.headers.get("Authorization");
 if (!bearer?.startsWith("Bearer ")) return response({error:"Authentication required"},401);
 try {
  const url=Deno.env.get("SUPABASE_URL");
  const project=Deno.env.get("MQB_SHADOW_PUBLICATION_PROJECT_REF");
  const publicKey=Deno.env.get("SUPABASE_ANON_KEY");
  const secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!project || !/^[a-z0-9]{20}$/.test(project) || url !== "https://"+project+".supabase.co" || !publicKey || !secret) return response({error:"Signing unavailable"},503);
  const auth={persistSession:false,autoRefreshToken:false};
  const caller=createClient(url,publicKey,{auth,global:{headers:{Authorization:bearer}}});
  const { data: {user}, error }=await caller.auth.getUser(bearer.slice(7));
  if (error || !user) return response({error:"Authentication required"},401);
  const {ids}=await req.json();
  if (!Array.isArray(ids) || ids.length<1 || ids.length>100
   || ids.some(id=>typeof id!=="string" || !uuid.test(id))) return response({error:"Invalid question selection"},400);
  const admin=createClient(url,secret,{auth});
  const assets=await signCurrentShadowAssets([...new Set<string>(ids)],async requested=>{
   const {data,error}=await caller.rpc("shadow_publication_asset_paths",{p_ids:requested});
   if (error) throw Error("Asset authorization failed");
   return data as AssetRow[];
  },async (paths,ttl)=>{
   const output: SignedAsset[]=[];
   for (let i=0;i<paths.length;i+=100) {
    const {data,error}=await admin.storage.from("exam-materials-private").createSignedUrls(paths.slice(i,i+100),ttl);
    if (error || !data) throw Error("Asset signing failed");
    for (const item of data) if (!item.error && item.path && item.signedUrl) output.push({path:item.path,signedUrl:item.signedUrl});
   }
   return output;
  });
  return response({assets});
 } catch {
  return response({error:"Could not sign published shadow assets"},503);
 }
});
