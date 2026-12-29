type Hints={getHighEntropyValues:(fields:string[])=>Promise<{model?:string,platform?:string,platformVersion?:string,fullVersionList?:Array<{brand:string,version:string}>}>}
export async function device(){
 const ua=navigator.userAgent
 const tablet=/iPad/.test(ua)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1
 const type=tablet?"tablet":/Mobile|iPhone/.test(ua)?"phone":/Android/.test(ua)?"tablet":"desktop"
 const os=tablet?"iPadOS":ua.match(/Android [\d.]+|Windows NT [\d.]+|Mac OS X [\d_]+|iPhone OS [\d_]+|Linux/)?.[0]?.replaceAll("_",".")||""
 const parsed=ua.match(/(SamsungBrowser|EdgA?|EdgiOS|OPR|FxiOS|Firefox|CriOS|Chrome|Version)\/([\d.]+)/g)||[]
 const app=parsed.find(x=>/^(SamsungBrowser|Edg|OPR|FxiOS|Firefox|CriOS)/.test(x))||parsed.find(x=>/^Chrome/.test(x))||parsed.find(x=>/^Version/.test(x))
 let browser=app?.replace(/^Version/,"Safari").replace(/^CriOS/,"Chrome").replace(/^FxiOS/,"Firefox").replace(/^Edg(?:iOS|A)?\//,"Edge/").replace("/"," ")||""
 let model=ua.match(/\bSM-[A-Z0-9-]+\b/i)?.[0]||""
 let platform=os
 try{
 const hints=await (navigator as Navigator&{userAgentData?:Hints}).userAgentData?.getHighEntropyValues(["model","platformVersion","fullVersionList"])
 if(hints?.model&&hints.model!=="K")model=hints.model
 if(hints?.platform==="Android"&&hints.platformVersion)platform="Android "+hints.platformVersion
 const full=hints?.fullVersionList?.find(v=>v.brand==="Google Chrome")
 if(full&&browser.startsWith("Chrome "))browser="Chrome "+full.version
 }catch{/* Restricted client hints leave only the reported UA. */}
 return {model:model.slice(0,120),type,os:platform.slice(0,120),browser:browser.slice(0,120)}
}