import { createClient } from "@supabase/supabase-js";

const testProject = "pyetsddztbxjmwdnqbnm";
const testRef = import.meta.env.VITE_MQB_TEST_PROJECT_REF;
const testKey = import.meta.env.VITE_MQB_TEST_PUBLISHABLE_KEY;
const useTest = testRef !== undefined || testKey !== undefined;
export const isMathsQuestionBankTest = useTest;
if (useTest && (testRef !== testProject || !/^sb_publishable_[\w-]+$/.test(testKey ?? ""))) {
 throw Error("An explicit MathsQuestionBank-Test project and publishable key are required.");
}

export const supabase = useTest
 ? createClient("https://" + testProject + ".supabase.co", testKey, {
    global: { fetch: (input, init) => {
     const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
     if (url.origin !== "https://" + testProject + ".supabase.co") throw Error("Unexpected Test API destination.");
     return fetch(input,{...init,redirect:"error"});
    } },
   })
 : createClient("https://ljisttslifnyrbuybfud.supabase.co","sb_publishable_R5W6lieR_GCYHZaoG10Hag_WKnBv4c-");
