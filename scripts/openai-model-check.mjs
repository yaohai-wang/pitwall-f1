// Read-only provider check. No Responses calls, budget writes, or secret-bearing errors.
export async function checkModel({key,billingConfirmed,model,fetcher=fetch}){
 if(!key?.trim())return {status:'missing_key',modelAvailable:null,networkCalls:0};
 if(!billingConfirmed)return {status:'billing_not_confirmed',modelAvailable:null,networkCalls:0};
 try{
  const response=await fetcher(`https://api.openai.com/v1/models/${encodeURIComponent(model)}`,{headers:{Authorization:`Bearer ${key.trim()}`},signal:AbortSignal.timeout(15000)});
  if(!response.ok)return {status:response.status===401?'invalid_key':response.status===403?'access_denied':response.status===404?'model_unavailable':response.status===429?'rate_limited':'provider_error',httpStatus:response.status,modelAvailable:false,networkCalls:1};
  const body=await response.json();
  return {status:body?.id===model?'model_available':'unexpected_model_response',modelAvailable:body?.id===model,networkCalls:1};
 }catch{return {status:'network_error',modelAvailable:null,networkCalls:1};}
}
