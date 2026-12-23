import { Component, type ReactNode } from 'react';
import { Box } from 'lucide-react';

export default class CanvasBoundary extends Component<{children:ReactNode},{error:boolean}> {
  state={error:false};
  static getDerivedStateFromError(){return {error:true};}
  componentDidMount(){try{const canvas=document.createElement('canvas');if(!(canvas.getContext('webgl2')||canvas.getContext('webgl')))this.setState({error:true});}catch{this.setState({error:true});}}
  render(){return this.state.error?<div className="canvas-error"><Box size={32}/><h2>The 3D workspace could not start</h2><p>Try reloading with hardware acceleration enabled in your browser. Your saved board remains in this browser.</p><button className="action" onClick={()=>location.reload()}>Reload workspace</button></div>:this.props.children;}
}
