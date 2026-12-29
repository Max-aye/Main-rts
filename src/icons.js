import {Play,Pause,Map,MapPinned,MapPin,CloudRain,Sun,Sunset,Moon,ChevronDown,VolumeX,Volume2,Settings2,Settings,Maximize,Minimize,Camera,Drone,Footprints,CircleHelp,Mouse,Navigation2,LocateFixed,X,Expand,Minus,Plus,Search,Star,Bookmark,BookmarkCheck,Heart,ExternalLink,Landmark,Utensils,Building2,ShoppingBag,Bed,Hospital,ArrowLeft,ArrowUpRight,ArrowRight,ArrowUp,ArrowDown,Bus,Trees,Info,Keyboard,SlidersHorizontal,Check,Copy,ChevronsUp,ChevronRight,Move,Globe,Compass,Eye,EyeOff,Crosshair,Locate,Layers,Hand,MousePointer2,Target,Pointer,ScanLine,PersonStanding,MousePointerClick,Fullscreen} from 'lucide'
const panorama=[['path',{d:'M2.5 5.3c5.1 2.2 13.9 2.2 19 0v12.1a26 26 0 0 0-19 0z'}],['path',{d:'m3.3 14.8 4.9-4.1 5.1 4.3 3.2-2.7 4.7 3.7'}],['circle',{cx:'15.8',cy:'9.85',r:'1.03'}],['path',{d:'M8 19.8a17 17 0 0 0 8 0m-1.6-1.3 1.7 1.3-1.4 1.7'}]]
const library={Play,Pause,Map,MapPinned,MapPin,CloudRain,Sun,Sunset,Moon,ChevronDown,VolumeX,Volume2,Settings2,Settings,Maximize,Minimize,Camera,Drone,Footprints,CircleHelp,Mouse,Navigation2,LocateFixed,X,Expand,Minus,Plus,Search,Star,Bookmark,BookmarkCheck,Heart,ExternalLink,Landmark,Utensils,Building2,ShoppingBag,Bed,Hospital,ArrowLeft,ArrowUpRight,ArrowRight,ArrowUp,ArrowDown,Bus,Trees,Info,Keyboard,SlidersHorizontal,Check,Copy,ChevronsUp,ChevronRight,Move,Globe,Compass,Eye,EyeOff,Crosshair,Locate,Layers,Hand,MousePointer2,Target,Pointer,ScanLine,PersonStanding,MousePointerClick,Fullscreen,panorama}
export function icon(name,size=20) {
  const shape=library[name]||library.MapPin
  const lines=shape.map(([tag,props])=>'<'+tag+' '+Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
  return '<svg aria-hidden="true" focusable="false" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+lines+'</svg>'
}
export function initIcons(el=document){
  el.querySelectorAll('i[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i,Number(i.dataset.s)||20))
}
