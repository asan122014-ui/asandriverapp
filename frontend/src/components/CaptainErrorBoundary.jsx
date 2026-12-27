import React from "react";
import CaptainSystemScreen from "./CaptainSystemScreen";
const support=()=>{window.location.href="mailto:info.asanrides@gmail.com";};
export default class CaptainErrorBoundary extends React.Component{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){console.error("Captain screen recovery activated.");}
  render(){
    return this.state.failed?<CaptainSystemScreen kind="error" onPrimary={()=>this.setState({failed:false})} onSecondary={support}/>:this.props.children;
  }
}
