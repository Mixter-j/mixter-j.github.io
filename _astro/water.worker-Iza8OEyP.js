(function(){function e(e){let t=0;return(n,r,i)=>{for(let[t,...n]of i)e[t](...n);Object.assign(e,n);let a=e.draw(r,Math.min(Math.max(0,r-t),.05));return t=r,a}}function t(t){let n=null,r;onmessage=async({data:i})=>{if(i.canvas){try{n=await t(i.canvas,i.size)}catch(e){console.warn(`WebGL en segundo plano no disponible:`,e)}return n&&(r=e(n)),postMessage(n?`ready`:`failed`)}if(!n)return;if(i.size)return n.resize(i.size);let a=r(i.state,i.time,i.calls);requestAnimationFrame(()=>postMessage(a?`drawn`:`wait`))}}function n(e,t){let n=e.getContext(`webgl2`,{antialias:!1,powerPreference:`high-performance`,failIfMajorPerformanceCaveat:!0});if(!n)return null;let r=n.createProgram();for(let[e,t]of[[n.VERTEX_SHADER,`#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`],[n.FRAGMENT_SHADER,`#version 300 es
precision highp float;
uniform vec2 R; uniform vec3 Q; uniform float T, D, S; // Q: sol (x en anchos desde el centro, y, radio en altos)
out vec4 o;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y);
}
float caustic(vec2 uv, float t){
  vec2 p = mod(uv * 6.2832, 6.2832) - 250., i = p; float c = 1.;
  for (int k = 0; k < 4; k++) {
    float q = t * (1. - 3.5 / float(k + 1));
    i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x));
    c += 1. / length(vec2(p.x / (sin(i.x + q) / .005), p.y / (cos(i.y + q) / .005)));
  }
  return clamp(pow(abs(1.17 - pow(c / 4., 1.4)), 8.), 0., 1.);
}
// oleaje en perspectiva: tres tamaños de ola que vienen hacia nosotros
float swell(vec2 w){ return n(w * vec2(1., 1.7)) * .58 + n(w * 2.3 + vec2(T * .22, 4.)) * .28 + n(w * vec2(4.6, 6.) - vec2(T * .3, 0.)) * .14; }
void main(){
  vec2 u = gl_FragCoord.xy / R; float a = R.x / R.y; vec2 p = vec2((u.x - .5) * a, u.y);
  float wave = .010 * sin(p.x * 4.6 + T * .8) + .006 * sin(p.x * 10.3 - T * 1.25) + .0028 * sin(p.x * 24. + T * 2.) + .0012 * sin(p.x * 57. - T * 2.7);
  float line = S + wave, hor = S + .105;
  float sx = Q.x * a, sr = Q.z;
  vec3 c;
  if (u.y > hor) {
    // cielo: arena caliente en el horizonte, agua clara arriba
    float k = clamp((u.y - hor) / .75, 0., 1.);
    c = mix(vec3(1., .87, .67), vec3(.80, .93, .93), smoothstep(0., .5, k));
    c = mix(c, vec3(.55, .82, .87), smoothstep(.4, 1.25, k));
    // sol: concéntrico con el sticker y un poco mayor, así lo enmarca. Disco con volumen y halos como una serigrafía.
    vec2 q = (p - vec2(sx, Q.y)) / sr; float d = length(q), aa = 1.4 / (R.y * sr);
    c += vec3(1., .55, .22) * exp(-max(d - .9, 0.) * 2.1) * .17;
    for (int k = 3; k > 0; k--) {
      float rk = 1. + .17 * float(k) + .012 * sin(T * .6 - float(k) * 1.1);
      c = mix(c, vec3(1., .90, .68), smoothstep(rk + aa, rk - aa, d) * .24);
    }
    vec3 disc = mix(vec3(.97, .42, .27), vec3(1., .70, .34), smoothstep(-.8, .15, q.y));
    disc = mix(disc, vec3(1., .90, .58), smoothstep(.0, 1.05, q.y));
    disc += .09 * smoothstep(.86, 1., d); // borde encendido
    c = mix(c, disc, smoothstep(1. + aa, 1. - aa, d));
    // nubes bajas: tiras finas que cruzan el sol junto al horizonte
    float row = (u.y - hor) * 30., rf = fract(row), ri = floor(row);
    float bank = smoothstep(.5, .72, n(vec2(p.x * 2.4 + ri * 9.7 + T * .02, ri))) * smoothstep(.0, .16, rf) * smoothstep(.62, .46, rf);
    c = mix(c, vec3(1., .95, .86), bank * .82 * smoothstep(7., 1., ri));
    c = mix(c, vec3(1., .97, .92), .5 * smoothstep(.55, .8, n(vec2(p.x * 1.5 + T * .012, u.y * 7.))) * smoothstep(.12, .5, k) * smoothstep(1., 1.3, d));
  } else if (u.y > line) {
    // superficie hasta el horizonte: cada ola tiene cara clara y espalda oscura, y rompe el reflejo del sol
    float z = (hor - u.y) / max(hor - line, .001), far = 1. / (z * .93 + .07);
    vec2 w = vec2((p.x - sx) * far * 5.2 + T * .06, far * 4.2 + T * .3);
    float f = swell(w), tilt = (f - swell(w + vec2(.05, .26))) * smoothstep(.0, .22, z);
    c = mix(vec3(.60, .80, .76), vec3(.16, .60, .65), smoothstep(0., .28, z));
    c = mix(c, vec3(.04, .40, .48), smoothstep(.2, 1., z));
    c += vec3(.52, .66, .60) * tilt * 1.5;
    c = mix(c, vec3(.45, .88, .82), smoothstep(.56, .8, f) * .3 * z); // luz que atraviesa la cresta
    float wide = sr * (1.02 + z * .55), path = exp(-pow((p.x - sx + tilt * .22) / wide, 2.) * 1.7);
    float glint = smoothstep(.0, .13, tilt + path * .05);
    c = mix(c, mix(vec3(1., .60, .33), vec3(1., .91, .66), smoothstep(.05, .24, tilt)), path * glint * .95);
    c = mix(c, vec3(1., .80, .54), path * smoothstep(.12, .0, z) * .75); // el sol toca el agua
    c += .55 * smoothstep(.86, .98, n(vec2(p.x * 95., z * 34. + T * 1.6))) * smoothstep(.1, .4, z) * (.25 + path); // chispas
    // segunda ola, justo detrás de la primera
    float l2 = line + .030 + .006 * sin(p.x * 6.3 + T * 1.05 + 1.7) + .0028 * sin(p.x * 17. - T * 1.5), b = l2 - u.y;
    c = mix(c, mix(vec3(.30, .78, .76), vec3(.05, .42, .50), smoothstep(0., .024, b)) + tilt * .5, smoothstep(-1. / R.y, 1.5 / R.y, b) * .62);
    c += vec3(.75, .85, .78) * exp(-abs(b) * 420.) * smoothstep(.3, .75, n(vec2(p.x * 9. + T * .3, 7.))) * .6;
    // espuma suelta sobre el labio
    float foam = smoothstep(.52, .72, n(vec2(p.x * 21. + T * .35, (u.y - line) * 190. + T * .2))) * smoothstep(.55, .3, n(vec2(p.x * 3.1 - T * .08, 11.)));
    c = mix(c, vec3(.95, 1., .98), foam * smoothstep(.015, .002, u.y - line) * .8);
  } else {
    float deep = D + (min(line, 1.) - u.y) * .3;
    c = mix(vec3(.10, .55, .60), vec3(.035, .33, .43), smoothstep(0., .34, deep));
    c = mix(c, vec3(.018, .15, .26), smoothstep(.25, .75, deep));
    c = mix(c, vec3(.008, .065, .13), smoothstep(.65, 1.35, deep));
    float lit = exp(-deep * 1.9);
    vec2 r = vec2(p.x - sx, u.y - 1.75); float g = atan(r.x, -r.y);
    float ray = n(vec2(g * 13. + T * .07, T * .05)) * n(vec2(g * 31. - T * .1, 3.));
    c += vec3(.38, .80, .78) * ray * smoothstep(-.35, 1.05, u.y) * (.25 + lit) * .62;
    c += vec3(.55, .95, .9) * caustic(p * vec2(1.1, 1.9) + vec2(0., -S * 1.9), T * .5 + 20.) * .3 * lit * smoothstep(.0, .12, line - u.y);
    float edge = line - u.y;
    // labio de cristal: filo claro, reflejo doblado debajo y burbujas pegadas a la superficie
    float ripple = n(vec2(p.x * 17. + T * .45, edge * 96. - T * .25)) * .7 + n(vec2(p.x * 41. - T * .3, edge * 150.)) * .3;
    c += vec3(.75, 1., .95) * (exp(-edge * 190.) * .75 + exp(-edge * 24.) * .14);
    c += vec3(.50, .92, .88) * smoothstep(.5, .72, ripple) * exp(-edge * 34.) * .42;
    c += vec3(1., .74, .46) * exp(-pow((p.x - sx) / (sr * 1.1), 2.) * 1.8) * exp(-edge * 15.) * (.35 + ripple * .5) * .42;
    if (edge < .05) {
      vec2 g = vec2(p.x * 62., edge * 62. + T * .12), id = floor(g); float rnd = h(id);
      float bd = length(fract(g) - .5 - .22 * vec2(sin(T + rnd * 40.), rnd - .5));
      c += vec3(.8, 1., .97) * smoothstep(.05, .0, abs(bd - .10 - rnd * .12)) * step(.8, rnd) * smoothstep(.05, .012, edge) * .5;
    }
  }
  c = mix(c, vec3(.86, 1., .99), smoothstep(2.2 / R.y, 0., u.y - line) * step(line, u.y)); // cresta sin escalones
  c += (h(gl_FragCoord.xy + fract(T)) - .5) * .018;
  o = vec4(c, 1.);
}`]]){let i=n.createShader(e);n.shaderSource(i,t),n.compileShader(i),n.attachShader(r,i)}n.linkProgram(r);let i=n.getExtension(`KHR_parallel_shader_compile`);n.bindBuffer(n.ARRAY_BUFFER,n.createBuffer()),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW);let a=null,o=!1,s=()=>{if(a||o)return!o;if(i&&!n.getProgramParameter(r,i.COMPLETION_STATUS_KHR))return!1;if(!n.getProgramParameter(r,n.LINK_STATUS))return!(o=!0);n.useProgram(r);let e=n.getAttribLocation(r,`p`);return n.enableVertexAttribArray(e),n.vertexAttribPointer(e,2,n.FLOAT,!1,0,0),a=Object.fromEntries([`R`,`T`,`D`,`S`,`Q`].map(e=>[e,n.getUniformLocation(r,e)])),!0},c=1,l=()=>{let r=Math.min(t.dpr*.82,t.w<768?.85:1)*c;e.width=Math.round(t.w*r),e.height=Math.round(t.h*r),n.viewport(0,0,e.width,e.height)};return l(),{depth:0,surface:.3,sun:[0,.4,.2],get detail(){return c},set detail(e){e!==c&&(c=e,l())},resize(e){t=e,l()},draw(t){return!s()||!a?!1:(n.uniform2f(a.R,e.width,e.height),n.uniform1f(a.T,t),n.uniform1f(a.D,this.depth),n.uniform1f(a.S,this.surface),n.uniform3f(a.Q,...this.sun),n.drawArrays(n.TRIANGLES,0,3),!0)}}}t(n)})();