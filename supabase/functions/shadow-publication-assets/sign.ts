export const publishedAssetTtlSeconds = 300;
export type AssetRow = { question_id: string; question_path: string; mark_path: string };
export type SignedAsset = { path: string; signedUrl: string };

export async function signCurrentShadowAssets(
 ids: string[],
 authorize: (ids: string[]) => Promise<AssetRow[]>,
 sign: (paths: string[], expiresIn: number) => Promise<SignedAsset[]>,
): Promise<SignedAsset[]> {
 const authorized = await authorize(ids);
 const paths = [...new Set(authorized.flatMap(row => [row.question_path, row.mark_path]))];
 if (paths.length === 0) return [];
 const signed = await sign(paths, publishedAssetTtlSeconds);
 // Discard URLs for rows withdrawn or changed while the signer was running.
 const current = new Map((await authorize(ids)).map(row => [row.question_id, row]));
 const stillAuthorized = new Set(authorized.filter(row => {
  const next = current.get(row.question_id);
  return next?.question_path === row.question_path && next.mark_path === row.mark_path;
 }).flatMap(row => [row.question_path, row.mark_path]));
 return signed.filter(row => stillAuthorized.has(row.path));
}
