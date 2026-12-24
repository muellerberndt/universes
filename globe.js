// This is a chart of receiver addresses in both views. Depth is for display only.
export function globe(canvas, tip, onLoop) {
  const g=canvas.getContext("2d")
  let start,loops=[],yaw=0,pitch=0,drag,frame,picks=[]
  const mint="#68ffcd", ember="#ff986c", gold="#ffe397"
  function centre([x,y,z]){
    yaw=Math.atan2(-x,z)
    pitch=Math.atan2(y,Math.hypot(x,z))
  }
  function draw(){
    if(!frame)return
    const {m,t,mode,markers,links,focus}=frame
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2)
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
    }
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
    const cx=w/2,cy=h/2,r=Math.min(cx,cy)*.93
    const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
    function project([x,y,z]){
      const depth=z*c-x*s
      return [cx+r*(x*c+z*s),cy-r*(y*cp-depth*sp),depth*cp+y*sp]
    }
    const homes=m.homes.map(project), vertices=m.vertices.map(project)
    const at=mode==="pair"||mode==="wind"?vertices:homes
    function disk([x,y],radius,color,outline=false){
      g.beginPath();g.arc(x,y,radius,0,Math.PI*2)
      if(outline){g.strokeStyle=color;g.stroke()}else{g.fillStyle=color;g.fill()}
    }
    function line(a,b,color){
      g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.strokeStyle=color;g.stroke()
    }
    const bg=g.createRadialGradient(cx-r*.25,cy-r*.36,r*.07,cx,cy,r)
    bg.addColorStop(0,"#174148");bg.addColorStop(.7,"#0c292f");bg.addColorStop(.97,"#0a2028");bg.addColorStop(1,"#1d4d51")
    disk([cx,cy],r,bg)
    g.lineWidth=.8
    disk([cx,cy],r,"#398688",true)
    const radius=homes.length<100?3:homes.length<500?2:1.45
    for(const [i,j] of m.contacts){
      const a=homes[i],b=homes[j],z=(a[2]+b[2])/2
      if(z<0)continue
      line(a,b,`rgba(109,188,193,${.09+.32*z})`)
    }
    loops=mode==="wind"?vertices:[]
    picks=[]
    homes.forEach(([x,y,z],i)=>{
      if(z<0)return
      const value=m.u[i][t],a=.18+z*.65
      disk([x,y],radius,value===null?"#233339":`rgba(161,203,206,${a})`)
      picks.push([x,y,`Home ${i} · ${value===null?"ended":"U = "+value}`])
    })
    g.lineWidth=2
    for(const [i,j] of links)if(at[i][2]>=0&&at[j][2]>=0)line(at[i],at[j],gold)
    for(const [id,value] of markers){
      const [x,y,z]=at[id]
      if(z<0)continue
      const zero=mode==="zero", negative=value<0
      const color=zero?gold:negative?ember:mint
      const radius=(zero?7:mode==="peak"||mode==="move"?3.45:4.65)*(.58+.42*z)
      g.shadowColor=color;g.shadowBlur=9
      disk([x,y],radius,color)
      g.shadowBlur=0
      if(radius>2.6){
        g.lineWidth=1.25
        line([x-radius*.57,y],[x+radius*.57,y],"#11242a")
        if(!negative)line([x,y-radius*.57],[x,y+radius*.57],"#11242a")
        if(zero)disk([x,y],radius+4,gold,true)
      }
      picks.push([x,y,(at===vertices?`Loop ${id} · winding ${value}`:`Home ${id} · U = ${m.u[id][t]}${zero?" · Z = 0":""}`)])
    }
    g.lineWidth=1.8
    for(const id of focus){
      const p=at[id]
      if(!p||p[2]<0)continue
      if(at===vertices){
        const ring=m.rings[id]
        ring.forEach((i,j)=>line(homes[i],homes[ring[(j+1)%ring.length]],"#f3fafa"))
      }else disk(p,14,"white",true)
    }
  }
  function rotate(dx,dy){
    yaw+=dx;pitch=Math.min(Math.PI/2,Math.max(-Math.PI/2,pitch+dy));draw()
  }
  canvas.onpointerdown=e=>{
    start=drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);tip.hidden=true
  }
  canvas.onpointercancel=()=>{drag=start=null}
  canvas.onpointerup=e=>{
    drag=null
    if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return
    let best=canvas.clientHeight/Math.sqrt(loops.length),id
    loops.forEach(([x,y,z],i)=>{
      const d=Math.hypot(e.offsetX-x,e.offsetY-y)
      if(z>=0&&d<best){best=d;id=i}
    })
    if(id!==undefined)onLoop(id)
  }
  canvas.onpointerleave=()=>{tip.hidden=true}
  canvas.onpointermove=e=>{
    if(drag){
      if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<=5)return
      start=null
      rotate((e.clientX-drag[0])*.009,(e.clientY-drag[1])*.009)
      drag=[e.clientX,e.clientY];return
    }
    let best=10,item
    for(const [x,y,msg] of picks){
      const distance=Math.hypot(e.offsetX-x,e.offsetY-y)
      if(distance<=best){best=distance;item=msg}
    }
    tip.hidden=!item
    if(item){
      tip.textContent=item
      tip.style.left=Math.max(0,Math.min(e.offsetX+10,canvas.clientWidth-tip.offsetWidth))+"px"
      tip.style.top=Math.max(0,e.offsetY-38)+"px"
    }
  }
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.16],ArrowDown:[0,.16]}[e.key]
    if(delta){rotate(...delta);e.preventDefault()}
  }
  new ResizeObserver(draw).observe(canvas)
  return (next,target)=>{frame=next;if(target)centre(target);tip.hidden=true;draw()}
}
