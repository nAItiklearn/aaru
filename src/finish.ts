import * as T from 'three'

// Gather bright pixels into a small buffer before mixing soft light back into
// the full resolution view. Depth samples keep the base of each block grounded.
const vertexShader = `varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`
export function finish(renderer: T.WebGLRenderer) {
  const world = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
  })
  const soft = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type: T.HalfFloatType })
  const screen = new T.Scene(),
    view = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const pixel = new T.Vector2()
  const uniforms = {
    base: { value: world.texture },
    zbuffer: { value: world.depthTexture },
    light: { value: soft.texture },
    pixel: { value: pixel },
    strength: { value: 1 },
  }
  const glow = new T.ShaderMaterial({
    vertexShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
 varying vec2 coord;
 uniform sampler2D base;
 uniform vec2 pixel;
 void main(){
    vec3 b=vec3(0.);
    for(int i=0;i<4;i++){
      vec2 tap=vec2(i%2,i/2)*2.-1.;
      vec3 c=texture2D(base,coord+tap*pixel*1.75).rgb;
      b+=max(c-.68,vec3(0.))*.25;
    }
    gl_FragColor=vec4(min(b,vec3(3.)),1.);
 }`,
  })
  const grade = new T.ShaderMaterial({
    vertexShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
 varying vec2 coord;
 uniform sampler2D base,zbuffer,light;
 uniform vec2 pixel;
 uniform float strength;
 float depth(vec2 uv){return .055/(1.-.9998472*texture2D(zbuffer,uv).r);}
 void main(){
    vec3 c=texture2D(base,coord).rgb;
    float d=depth(coord),occlusion=0.;
    vec2 stepUV=pixel*min(30.,190./d);
    vec2 axis=vec2(1.,0.);
    vec3 bloom=texture2D(light,coord).rgb*2.;
    for(int i=0;i<8;i++){
      axis=mat2(-.737,.676,-.676,-.737)*axis;
      float r=(float(i)+1.)*.125;
      vec2 sampleOffset=axis*stepUV*r;
      float a=d-depth(coord+sampleOffset),b=d-depth(coord-sampleOffset);
      float edge=max(.002*d,.012);
      occlusion+=smoothstep(edge,edge*3.,min(max(a,b),a+b))*(1.-smoothstep(.35,2.,max(a,b)));
      bloom+=texture2D(light,coord+axis*pixel*(6.+r*32.)).rgb;
    }
    c*=1.-.066*occlusion;
    c+=bloom*.062*strength;
    c*=1.08-.4*dot(coord-.5,coord-.5);
    c=mix(c,c*(1.+c*.13)/(.91+c*.54),smoothstep(vec3(.36),vec3(1.),c));
    c=pow(max(c,vec3(0.)),vec3(1.04,1.035,1.02))+vec3(.004,.005,.008);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
 }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), glow)
  screen.add(quad)
  const dims = new T.Vector2()
  return (scene: T.Scene, camera: T.Camera, q: number, title: boolean) => {
    if (!q || !renderer.extensions.has('EXT_color_buffer_float')) {
      renderer.render(scene, camera)
      return
    }
    renderer.getDrawingBufferSize(dims)
    pixel.set(1 / dims.x, 1 / dims.y)
    world.setSize(dims.x, dims.y)
    soft.setSize(Math.ceil(dims.x / 6), Math.ceil(dims.y / 6))
    uniforms.strength.value = title ? 1.8 : 1
    renderer.setRenderTarget(world)
    renderer.render(scene, camera)
    const info = { ...renderer.info.render }
    quad.material = glow
    renderer.setRenderTarget(soft)
    renderer.render(screen, view)
    quad.material = grade
    renderer.setRenderTarget(null)
    renderer.render(screen, view)
    return info
  }
}
