// Some browsers conceal the GPU model. Use sustained frame times to adapt
// independently of that hint. Separate entry and exit thresholds avoid changing
// framebuffer size every frame near a boundary.
export class MotionQuality{
  constructor(software=false){
    this.software=software
    this.reset()
  }
  reset(){
    this.level=this.software?2:0
    this.width=this.software?475:880
    this.bad=this.good=this.tiny=0
    this.warmup=2
  }
  sample(ms){
    // Ignore the first frames after a jump, shader compilation, and background tabs.
    if(!Number.isFinite(ms)||ms<1||ms>1500)return
    if(this.warmup){this.warmup--;return}
    const limit=this.level===0?44:this.level===1?73:63
    this.bad=ms>limit?this.bad+1:Math.max(0,this.bad-2)
    this.good=ms<27?this.good+1:0
    this.tiny=ms<20?this.tiny+1:0
    if(this.bad>=5){
      if(this.level<2)this.level++
      else if(this.width>500)this.width=this.width>680?650:480
      this.bad=this.good=this.tiny=0;this.warmup=2
    }else if(!this.software&&this.level===1&&this.good>55){
      this.reset()
    }else if(!this.software&&this.level===2&&this.good>45&&this.width<880){
      this.width=this.width<600?650:880
      this.warmup=2;this.good=this.tiny=0
    }else if(!this.software&&this.level===2&&this.tiny>200){
      this.level=1
      this.warmup=2;this.good=this.tiny=0
    }
  }
  scale(ratio,span){
    if(this.level===2)return Math.min(ratio,this.width/Math.max(1,span))
    return this.level===1?ratio*.75:ratio
  }
}
