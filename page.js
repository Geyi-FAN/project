const filters = document.querySelectorAll('[data-filter]')
const projects = document.querySelectorAll('.row')
for (const button of filters) {
  button.onclick = () => {
    for (const tab of filters) tab.setAttribute('aria-pressed', tab === button)
    const category = button.dataset.filter
    for (const row of projects) row.hidden = category !== 'all' && row.dataset.type !== category
    document.querySelector('#count').textContent = String(document.querySelectorAll('.row:not([hidden])').length).padStart(2,'0')
  }
}
const lang = document.querySelector('#lang')
lang.onclick = () => {
  const en = document.documentElement.lang !== 'en'
  for (const el of document.querySelectorAll('[data-en]')) {
    el.dataset.zh ??= el.textContent
    el.textContent = en ? el.dataset.en : el.dataset.zh
  }
  const group = document.querySelector('.filters')
  group.setAttribute('aria-label', en ? group.dataset.label : '项目分类')
  document.documentElement.lang = en ? 'en' : 'zh-CN'
  lang.textContent = en ? '中文' : 'EN'
  lang.lang = en ? 'zh-CN' : 'en'
}

// Draw the trefoil as a set of depth-sorted quadrilaterals.
function drawKnot() {
  const ctx = document.querySelector('canvas').getContext('2d')
  const {sin,cos,PI,hypot} = Math
  const curve = t => [sin(t)+2*sin(2*t), cos(t)-2*cos(2*t), -1.13*sin(3*t)]
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x]
  const unit = v => v.map(x => x/hypot(...v))
  function ring(t) {
    const p = curve(t), q = curve(t+.0001)
    const tangent = unit(q.map((x,i) => x-p[i]))
    const u = unit(cross(tangent,[0,0,1])), v = cross(tangent,u)
    return Array.from({length:36},(_,j) => {
      const a = 2*PI*j/36
      const [x,y,z] = p.map((x,i) => x+.665*(u[i]*cos(a)+v[i]*sin(a)))
      return [(x*.96+y*.28)*105, (x*.28-y*.96)*78+z*21, z*.96+y*.27]
    })
  }
  const faces = []
  let last = ring(0)
  for (let i=1;i<=168;i++) {
    const next = ring(i*PI/84)
    for (let j=0;j<36;j++) {
      const k = (j+1)%36
      const points = [last[j],next[j],next[k],last[k]]
      faces.push({points, depth:points.reduce((s,p)=>s+p[2],0)/4})
    }
    last = next
  }
  const vertices = faces.flatMap(f=>f.points)
  const center = d => (Math.max(...vertices.map(v=>v[d]))+Math.min(...vertices.map(v=>v[d])))/2
  ctx.translate(480-center(0),300-center(1))
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1.6
  ctx.strokeStyle = '#2149fb'
  for (const {points,depth} of faces.sort((a,b)=>a.depth-b.depth)) {
    ctx.fillStyle = 'hsl(226 100% '+(94+depth*3)+'%)'
    ctx.beginPath()
    for (const [x,y] of points) ctx.lineTo(x,y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
}
drawKnot()
