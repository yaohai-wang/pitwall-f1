/* global document, window, requestAnimationFrame, cancelAnimationFrame, performance */
// Original small 2D incompressible-flow study: advection, pressure projection, dye.
// No React Bits code or assets are copied. Loaded only after an eligible intro toggle.
export function createFluid(host,hex){
 const canvas=document.createElement('canvas');canvas.className='fluid-canvas';canvas.setAttribute('aria-hidden','true');
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'low-power'});
 if(!gl||!gl.getExtension('EXT_color_buffer_float'))return null;
 const programs=[],textures=[],buffers=[];let frame=0,destroyed=false;
 try{
  const vs=`#version 300 es
  in vec2 position;out vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
  const pre=`#version 300 es
  precision highp float;in vec2 uv;out vec4 frag;uniform sampler2D field;uniform sampler2D velocity;uniform sampler2D pressure;uniform sampler2D divergence;uniform vec2 pixel;uniform vec2 point;uniform vec3 color;uniform float aspect;uniform float dt;uniform float decay;
  `;
  function program(body){const p=gl.createProgram();for(const [type,src]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,pre+body]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));programs.push(p);return p;}
  const advect=program(`void main(){vec2 back=clamp(uv-dt*texture(velocity,uv).xy,pixel,1.-pixel);frag=texture(field,back)*decay;}`);
  const splat=program(`void main(){vec2 diff=(uv-point)*vec2(aspect,1.);float weight=exp(-dot(diff,diff)/.0013);frag=texture(field,uv)+vec4(color*weight,0.);}`);
  const div=program(`void main(){float l=texture(velocity,uv-vec2(pixel.x,0)).x;float r=texture(velocity,uv+vec2(pixel.x,0)).x;float b=texture(velocity,uv-vec2(0,pixel.y)).y;float t=texture(velocity,uv+vec2(0,pixel.y)).y;frag=vec4((r-l+t-b)*.5,0,0,1);}`);
  const pressurePass=program(`void main(){float l=texture(pressure,uv-vec2(pixel.x,0)).x;float r=texture(pressure,uv+vec2(pixel.x,0)).x;float b=texture(pressure,uv-vec2(0,pixel.y)).x;float t=texture(pressure,uv+vec2(0,pixel.y)).x;frag=vec4((l+r+b+t-texture(divergence,uv).x)*.25,0,0,1);}`);
  const project=program(`void main(){float l=texture(pressure,uv-vec2(pixel.x,0)).x;float r=texture(pressure,uv+vec2(pixel.x,0)).x;float b=texture(pressure,uv-vec2(0,pixel.y)).x;float t=texture(pressure,uv+vec2(0,pixel.y)).x;vec2 v=texture(velocity,uv).xy-.5*vec2(r-l,t-b);if(uv.x<pixel.x||uv.x>1.-pixel.x)v.x=0.;if(uv.y<pixel.y||uv.y>1.-pixel.y)v.y=0.;frag=vec4(v,0,1);}`);
  const display=program(`void main(){vec3 c=max(texture(field,uv).rgb,vec3(0));float density=max(c.r,max(c.g,c.b));frag=vec4(c/(.2+density),min(density*.38,.35));}`);
  const quad=gl.createBuffer();buffers.push(quad);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const w=160,h=Math.max(64,Math.round(w*host.clientHeight/host.clientWidth));
  function target(){const texture=gl.createTexture();textures.push(texture);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);const fb=gl.createFramebuffer();buffers.push(fb);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Float framebuffer unsupported');gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return {texture,fb};}
  const velocity=[target(),target()],dye=[target(),target()],pressure=[target(),target()],divergence=target();
  const swap=a=>a.reverse();
  const dims=()=>{canvas.width=Math.min(host.clientWidth,1440);canvas.height=Math.min(host.clientHeight,1000);};dims();
  function pass(p,out,inputs={},values={}){gl.useProgram(p);const position=gl.getAttribLocation(p,'position');gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);gl.bindFramebuffer(gl.FRAMEBUFFER,out?.fb??null);gl.viewport(0,0,out?w:canvas.width,out?h:canvas.height);let n=0;for(const [key,value]of Object.entries(inputs)){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,value.texture);gl.uniform1i(gl.getUniformLocation(p,key),n++);}const uniforms={pixel:[1/w,1/h],aspect:host.clientWidth/host.clientHeight,...values};for(const [key,v]of Object.entries(uniforms)){const loc=gl.getUniformLocation(p,key);if(Array.isArray(v)){if(v.length===2)gl.uniform2fv(loc,v);else gl.uniform3fv(loc,v);}else gl.uniform1f(loc,v);}gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
  let pending=null,lastPoint=null,previous=performance.now(),activeUntil=0;
  const color=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  function tick(now){frame=0;if(destroyed||document.hidden||now>activeUntil)return;const dt=Math.min((now-previous)/1000,.025);previous=now;
   if(pending){pass(splat,velocity[1],{field:velocity[0]},{point:pending.point,color:[pending.dx*12,pending.dy*12,0]});swap(velocity);pass(splat,dye[1],{field:dye[0]},{point:pending.point,color:color.map(c=>c*.7+.06)});swap(dye);pending=null;}
   pass(advect,velocity[1],{velocity:velocity[0],field:velocity[0]},{dt,decay:.985});swap(velocity);
   pass(div,divergence,{velocity:velocity[0]});
   for(let i=0;i<12;i++){pass(pressurePass,pressure[1],{pressure:pressure[0],divergence});swap(pressure);}
   pass(project,velocity[1],{velocity:velocity[0],pressure:pressure[0]});swap(velocity);
   pass(advect,dye[1],{velocity:velocity[0],field:dye[0]},{dt,decay:.978});swap(dye);
   pass(display,null,{field:dye[0]});frame=requestAnimationFrame(tick);
  }
  function move(e){if(e.pointerType==='touch')return;const r=host.getBoundingClientRect(),point=[(e.clientX-r.left)/r.width,1-(e.clientY-r.top)/r.height];if(lastPoint)pending={point,dx:Math.max(-.06,Math.min(.06,point[0]-lastPoint[0])),dy:Math.max(-.06,Math.min(.06,point[1]-lastPoint[1]))};lastPoint=point;activeUntil=performance.now()+4500;if(!frame){previous=performance.now();frame=requestAnimationFrame(tick);}}
  const leave=()=>{lastPoint=null;};
  const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}};
  host.append(canvas);host.addEventListener('pointermove',move,{passive:true});host.addEventListener('pointerleave',leave);window.addEventListener('resize',dims);document.addEventListener('visibilitychange',visibility);
  return {destroy(){destroyed=true;cancelAnimationFrame(frame);host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);window.removeEventListener('resize',dims);document.removeEventListener('visibilitychange',visibility);canvas.remove();for(const p of programs)gl.deleteProgram(p);for(const x of textures)gl.deleteTexture(x);gl.deleteBuffer(quad);for(const x of buffers.slice(1))gl.deleteFramebuffer(x);gl.getExtension('WEBGL_lose_context')?.loseContext();}};
 }catch(error){canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();window.console.warn('Fluid prototype unavailable:',error.message);return null;}
}
