!function(){try{var e="undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{},t=(new e.Error).stack;t&&(e._sentryDebugIds=e._sentryDebugIds||{},e._sentryDebugIds[t]="d031b98e-ede4-4c08-8a45-3ea96ea183cd",e._sentryDebugIdIdentifier="sentry-dbid-d031b98e-ede4-4c08-8a45-3ea96ea183cd")}catch(e){}}(),(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[8104],{54112:function(e,t,s){Promise.resolve().then(s.bind(s,79520))},96786:function(e,t,s){"use strict";s.d(t,{u:function(){return u}});var a=s(27573),n=s(1138),r=s(2366),l=s(8577),i=s(1871),c=s(1804),d=s(87659),o=s(7653),x=s(67762);function u(e){let{currentCategory:t="overview",currentPageTitle:s="Overview"}=e,[u,h]=(0,o.useState)("Nov'26"),[m,f]=(0,o.useState)("All"),[p,y]=(0,o.useState)(null),v=(0,o.useRef)(null);return(0,o.useEffect)(()=>{let e=e=>{v.current&&!v.current.contains(e.target)&&y(null)},t=e=>{"Escape"===e.key&&y(null)};return document.addEventListener("mousedown",e),document.addEventListener("keydown",t),()=>{document.removeEventListener("mousedown",e),document.removeEventListener("keydown",t)}},[]),(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)(x.A,{activeView:"welcome",currentModule:"employee",activeCategory:t}),(0,a.jsx)("div",{className:"border-b border-[#E2E8F0] bg-white px-4 py-2 sm:px-6 select-none z-30 relative",children:(0,a.jsxs)("div",{className:"flex flex-wrap items-center justify-between gap-4",children:[(0,a.jsxs)("div",{className:"flex items-center gap-4",children:[(0,a.jsxs)("div",{className:"flex items-center gap-1.5 text-xs text-slate-500",children:[(0,a.jsxs)(d.default,{href:"/admin",className:"text-[#0284C7] hover:underline font-normal flex items-center gap-1",children:[(0,a.jsx)("span",{className:"w-1.5 h-1.5 rounded-full bg-[#00A389]"}),"Home"]}),(0,a.jsx)(n.Z,{className:"h-3 w-3 text-slate-400"}),(0,a.jsx)(d.default,{href:"/admin/employee/main/overview",className:"text-[#0284C7] hover:underline font-normal",children:"Employee"}),s&&"Overview"!==s&&(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)(n.Z,{className:"h-3 w-3 text-slate-400"}),(0,a.jsx)("span",{className:"font-medium text-slate-800",children:s})]})]}),(0,a.jsxs)("div",{className:"hidden md:flex items-center gap-1 text-xs relative",ref:v,children:[(0,a.jsx)(d.default,{href:"/admin/employee/main/overview",className:"rounded-full px-3 py-1 font-semibold transition ".concat("overview"===t?"bg-[#E6FFFA] text-[#0D9488] border border-[#38B2AC]":"text-slate-600 hover:bg-slate-100"),children:"Employee"}),["main","information","admin","setup"].map(e=>{let s=x.U[e];if(!s)return null;let n=t===e,l=p===e;return(0,a.jsxs)("div",{className:"relative",onMouseEnter:()=>y(e),children:[(0,a.jsxs)("button",{type:"button",onClick:()=>y(t=>t===e?null:e),className:"flex items-center gap-1 rounded-md px-2.5 py-1 text-xs transition ".concat(l||n?"font-semibold text-[#0D9488] bg-[#E6FFFA]":"text-slate-600 hover:bg-slate-100 hover:text-slate-900"),children:[s.label,(0,a.jsx)(r.Z,{className:"h-3 w-3 transition-transform duration-150 ".concat(l?"rotate-180 text-[#0D9488]":"text-slate-400")})]}),l&&(0,a.jsxs)("div",{className:"absolute left-0 top-full mt-1.5 z-50 w-56 rounded-md border border-[#E2E8F0] bg-white py-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.1)] max-h-[380px] overflow-y-auto animate-in fade-in-50 zoom-in-95 duration-100",onMouseEnter:()=>y(e),onMouseLeave:()=>y(null),children:[(0,a.jsx)("div",{className:"px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1 mb-1",children:s.label}),s.items.map(e=>(0,a.jsxs)(d.default,{href:e.href,onClick:()=>y(null),className:"flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-[#F0FDF4] hover:text-[#0D9488] transition group",children:[(0,a.jsx)("div",{className:"w-1 h-1 rounded-full bg-[#00A389] shrink-0 group-hover:scale-125 transition-transform"}),(0,a.jsx)("span",{className:"truncate group-hover:translate-x-0.5 transition-transform",children:e.label})]},e.label))]})]},e)})]})]}),(0,a.jsxs)("div",{className:"hidden sm:flex items-center gap-3 text-xs",children:[(0,a.jsxs)("div",{className:"flex items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-slate-700 shadow-2xs",children:[(0,a.jsx)(l.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,a.jsx)("span",{children:"Payroll Month:"}),(0,a.jsx)("span",{className:"font-semibold text-slate-900",children:u}),(0,a.jsx)(r.Z,{className:"h-3 w-3 text-slate-400 ml-1"})]}),(0,a.jsxs)("div",{className:"flex items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-slate-700 shadow-2xs",children:[(0,a.jsx)(i.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,a.jsx)("span",{className:"font-semibold text-slate-900",children:m}),(0,a.jsx)(r.Z,{className:"h-3 w-3 text-slate-400 ml-1"})]}),(0,a.jsx)("button",{title:"Recent History",type:"button",className:"flex h-7 w-7 items-center justify-center rounded border border-[#CBD5E1] bg-white text-slate-600 hover:bg-slate-50 shadow-2xs",children:(0,a.jsx)(c.Z,{className:"h-3.5 w-3.5"})})]})]})})]})}},79520:function(e,t,s){"use strict";s.r(t),s.d(t,{default:function(){return d}});var a=s(27573),n=s(14716),r=s(24114),l=s(46095),i=s(7653),c=s(96786);function d(){var e;let{current:t,workspaces:s}=(0,n.c)(),d=null!=t?t:null===(e=s[0])||void 0===e?void 0:e._id;(0,l.aM)(r.hi.employees.list,d?{workspaceId:d}:"skip");let[o,x]=(0,i.useState)("all"),[u,h]=(0,i.useState)("");return(0,a.jsxs)("div",{className:"flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800",children:[(0,a.jsx)(c.u,{currentCategory:"main",currentPageTitle:"Organization Chart"}),(0,a.jsxs)("div",{className:"mx-4 sm:mx-8 mt-4 space-y-4 pb-12",children:[(0,a.jsxs)("div",{className:"flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3",children:[(0,a.jsxs)("div",{children:[(0,a.jsx)("h2",{className:"text-lg font-semibold text-slate-900",children:"Organization Chart"}),(0,a.jsx)("p",{className:"text-xs text-slate-500",children:"Interactive visual reporting tree and department leadership hierarchy"})]}),(0,a.jsx)("div",{className:"flex items-center gap-2",children:(0,a.jsx)("span",{className:"text-xs text-slate-500",children:"Total Nodes: 33"})})]}),(0,a.jsxs)("div",{className:"rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-2xs min-h-[460px] flex flex-col items-center",children:[(0,a.jsxs)("div",{className:"flex flex-col items-center",children:[(0,a.jsxs)("div",{className:"w-64 rounded-lg border-2 border-sky-500 bg-sky-50/50 p-3 shadow-xs text-center transition hover:shadow-md",children:[(0,a.jsx)("div",{className:"mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-sky-600 text-white font-bold text-xs mb-2",children:"DO"}),(0,a.jsx)("h4",{className:"text-xs font-bold text-slate-900",children:"Dev Owner"}),(0,a.jsx)("p",{className:"text-[11px] font-medium text-sky-700",children:"Managing Director & CEO"}),(0,a.jsx)("p",{className:"text-[10px] text-slate-500 mt-1",children:"3 Direct Reports"})]}),(0,a.jsx)("div",{className:"h-8 w-0.5 bg-slate-300"})]}),(0,a.jsxs)("div",{className:"w-[480px] h-0.5 bg-slate-300 relative",children:[(0,a.jsx)("div",{className:"absolute left-0 top-0 h-4 w-0.5 bg-slate-300"}),(0,a.jsx)("div",{className:"absolute right-0 top-0 h-4 w-0.5 bg-slate-300"})]}),(0,a.jsxs)("div",{className:"flex items-start justify-between w-[560px] pt-4 gap-8",children:[(0,a.jsxs)("div",{className:"flex-1 flex flex-col items-center",children:[(0,a.jsxs)("div",{className:"w-60 rounded-lg border border-slate-200 bg-white p-3 shadow-xs text-center hover:border-sky-300 transition",children:[(0,a.jsx)("div",{className:"mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-purple-100 text-purple-700 font-bold text-xs mb-1.5",children:"AK"}),(0,a.jsx)("h4",{className:"text-xs font-bold text-slate-900",children:"Arun Kumar"}),(0,a.jsx)("p",{className:"text-[11px] text-slate-600",children:"Head of Engineering"}),(0,a.jsx)("p",{className:"text-[10px] text-slate-400 mt-0.5",children:"Engineering & AI"})]}),(0,a.jsx)("div",{className:"h-6 w-0.5 bg-slate-300"}),(0,a.jsxs)("div",{className:"w-56 rounded-md border border-slate-100 bg-slate-50/80 p-2.5 shadow-2xs text-center",children:[(0,a.jsxs)("div",{className:"flex items-center justify-center gap-2 mb-1",children:[(0,a.jsx)("div",{className:"h-6 w-6 rounded-full bg-slate-200 text-[10px] font-bold flex items-center justify-center",children:"NK"}),(0,a.jsx)("span",{className:"text-xs font-semibold text-slate-800",children:"Nirmala Khadka"})]}),(0,a.jsx)("p",{className:"text-[10px] text-slate-500",children:"Full Stack Engineer"})]})]}),(0,a.jsxs)("div",{className:"flex-1 flex flex-col items-center",children:[(0,a.jsxs)("div",{className:"w-60 rounded-lg border border-slate-200 bg-white p-3 shadow-xs text-center hover:border-sky-300 transition",children:[(0,a.jsx)("div",{className:"mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs mb-1.5",children:"DA"}),(0,a.jsx)("h4",{className:"text-xs font-bold text-slate-900",children:"Dev Admin"}),(0,a.jsx)("p",{className:"text-[11px] text-slate-600",children:"HR Administrator"}),(0,a.jsx)("p",{className:"text-[10px] text-slate-400 mt-0.5",children:"Human Resources"})]}),(0,a.jsx)("div",{className:"h-6 w-0.5 bg-slate-300"}),(0,a.jsxs)("div",{className:"w-56 rounded-md border border-slate-100 bg-slate-50/80 p-2.5 shadow-2xs text-center",children:[(0,a.jsxs)("div",{className:"flex items-center justify-center gap-2 mb-1",children:[(0,a.jsx)("div",{className:"h-6 w-6 rounded-full bg-slate-200 text-[10px] font-bold flex items-center justify-center",children:"HJ"}),(0,a.jsx)("span",{className:"text-xs font-semibold text-slate-800",children:"Harsitha J"})]}),(0,a.jsx)("p",{className:"text-[10px] text-slate-500",children:"AI Specialist"})]})]})]})]})]})]})}},66398:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("CalendarCheck",[["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M16 2v4",key:"4m81vk"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2",key:"1hopcy"}],["path",{d:"M3 10h18",key:"8toen8"}],["path",{d:"m9 16 2 2 4-4",key:"19s6y9"}]])},8577:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("Calendar",[["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M16 2v4",key:"4m81vk"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2",key:"1hopcy"}],["path",{d:"M3 10h18",key:"8toen8"}]])},6741:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("ChartColumn",[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16",key:"c24i48"}],["path",{d:"M18 17V9",key:"2bz60n"}],["path",{d:"M13 17V5",key:"1frdt8"}],["path",{d:"M8 17v-3",key:"17ska0"}]])},2366:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]])},1138:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("ChevronRight",[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]])},89274:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("ChevronUp",[["path",{d:"m18 15-6-6-6 6",key:"153udz"}]])},1804:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("Clock",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["polyline",{points:"12 6 12 12 16 14",key:"68esgv"}]])},66424:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("CreditCard",[["rect",{width:"20",height:"14",x:"2",y:"5",rx:"2",key:"ynyp8z"}],["line",{x1:"2",x2:"22",y1:"10",y2:"10",key:"1b3vmo"}]])},99517:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("GitPullRequest",[["circle",{cx:"18",cy:"18",r:"3",key:"1xkwt0"}],["circle",{cx:"6",cy:"6",r:"3",key:"1lh9wr"}],["path",{d:"M13 6h3a2 2 0 0 1 2 2v7",key:"1yeb86"}],["line",{x1:"6",x2:"6",y1:"9",y2:"21",key:"rroup"}]])},47775:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("HeartHandshake",[["path",{d:"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",key:"c3ymky"}],["path",{d:"M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66",key:"4oyue0"}],["path",{d:"m18 15-2-2",key:"60u0ii"}],["path",{d:"m15 18-2-2",key:"6p76be"}]])},48333:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("House",[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"1d0kgt"}]])},55792:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("KeyRound",[["path",{d:"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",key:"1s6t7t"}],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor",key:"w0ekpg"}]])},71071:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("Lock",[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]])},21999:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("LogOut",[["path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",key:"1uf3rs"}],["polyline",{points:"16 17 21 12 16 7",key:"1gabdz"}],["line",{x1:"21",x2:"9",y1:"12",y2:"12",key:"1uyos4"}]])},16738:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("Search",[["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}],["path",{d:"m21 21-4.3-4.3",key:"1qie3q"}]])},24847:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("Server",[["rect",{width:"20",height:"8",x:"2",y:"2",rx:"2",ry:"2",key:"ngkwjq"}],["rect",{width:"20",height:"8",x:"2",y:"14",rx:"2",ry:"2",key:"iecqi9"}],["line",{x1:"6",x2:"6.01",y1:"6",y2:"6",key:"16zg32"}],["line",{x1:"6",x2:"6.01",y1:"18",y2:"18",key:"nzw8ys"}]])},36898:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("Settings",[["path",{d:"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",key:"1qme2f"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]])},73122:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("ShieldAlert",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]])},35325:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("Sparkles",[["path",{d:"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",key:"4pj2yx"}],["path",{d:"M20 3v4",key:"1olli1"}],["path",{d:"M22 5h-4",key:"1gvqau"}],["path",{d:"M4 17v2",key:"vumght"}],["path",{d:"M5 18H3",key:"zchphs"}]])},91535:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("User",[["path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2",key:"975kel"}],["circle",{cx:"12",cy:"7",r:"4",key:"17ys0d"}]])},1871:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("Users",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["path",{d:"M16 3.13a4 4 0 0 1 0 7.75",key:"1da9ce"}]])},87659:function(e,t,s){"use strict";s.d(t,{default:function(){return n.a}});var a=s(65469),n=s.n(a)}},function(e){e.O(0,[6095,3031,5469,8958,7762,1293,3045,1744],function(){return e(e.s=54112)}),_N_E=e.O()}]);