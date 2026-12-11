import {Component,type ReactNode} from "react";

type Props={label:string;children:ReactNode;onExit?:()=>void};
type State={failed:boolean;revision:number};
// A failed presentation module must never expose exception details, retry a
// financial action, or prevent navigation to unrelated authorised modules.
export class ModuleBoundary extends Component<Props,State>{
 state:State={failed:false,revision:0};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(!this.state.failed)return <div key={this.state.revision} className="contents">{this.props.children}</div>;
  return <section role="alert" className="m-2 rounded-xl border border-amber-600/60 bg-slate-900 p-4 text-slate-100">
   <h2 className="font-semibold">{this.props.label} unavailable</h2>
   <p className="mt-1 text-sm">This view could not be displayed. Other authorised modules remain available. Any interrupted save requires verification in the owning application.</p>
   <div className="mt-3 flex flex-wrap gap-2">
    <button type="button" className="rounded border border-slate-500 px-3 py-2 text-sm" onClick={()=>this.setState(s=>({failed:false,revision:s.revision+1}))}>Reload view</button>
    {this.props.onExit&&<button type="button" className="rounded border border-slate-500 px-3 py-2 text-sm" onClick={this.props.onExit}>Return to overview</button>}
   </div>
  </section>;
 }
}
