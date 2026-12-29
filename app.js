const $=id=>document.getElementById(id);let audioUrl=null;
$("script").addEventListener("input",()=>{$("count").textContent=$("script").value.length.toLocaleString()+" / 2,500"});
$("clear").onclick=()=>{$("script").value="";$("script").dispatchEvent(new Event("input"))};
$("pace").oninput=e=>$("paceOut").textContent=Number(e.target.value).toFixed(1)+"×";
$("pitch").oninput=e=>$("pitchOut").textContent=Number(e.target.value).toFixed(1);
$("generate").onclick=async()=>{
 const text=$("script").value.trim();$("error").hidden=true;
 if(!text){$("error").textContent="Please enter some text first.";$("error").hidden=false;return}
 const payload={text,language_code:$("language").value,model:$("model").value,speaker:$("speaker").value.trim(),pace:Number($("pace").value),pitch:Number($("pitch").value),output_audio_codec:$("codec").value};
 if(!payload.speaker){$("error").textContent="Enter a valid speaker ID.";$("error").hidden=false;return}
 $("generate").disabled=true;$("busy").hidden=false;$("empty").hidden=true;$("result").hidden=true;
 try{const res=await fetch("/.netlify/functions/tts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const data=await res.json();if(!res.ok)throw Error(data.error||"Request failed ("+res.status+")");if(!data.audios?.[0])throw Error("No audio returned. Check model and speaker ID.");
 const raw=atob(data.audios[0]),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 const mime={mp3:"audio/mpeg",flac:"audio/flac",aac:"audio/aac",wav:"audio/wav"}[payload.output_audio_codec];if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=URL.createObjectURL(new Blob([bytes],{type:mime}));$("player").src=audioUrl;$("download").href=audioUrl;$("download").download="vaani-voice."+payload.output_audio_codec;$("result").hidden=false;
 }catch(e){$("error").textContent=e.message||"Something went wrong.";$("error").hidden=false;$("empty").hidden=false}finally{$("busy").hidden=true;$("generate").disabled=false}
};