!function(){try{var e="undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{},t=(new e.Error).stack;t&&(e._sentryDebugIds=e._sentryDebugIds||{},e._sentryDebugIds[t]="dc4cce96-e360-43d8-8f82-f5d4f85a0e7f",e._sentryDebugIdIdentifier="sentry-dbid-dc4cce96-e360-43d8-8f82-f5d4f85a0e7f")}catch(e){}}();"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[774],{96786:function(e,t,a){a.d(t,{u:function(){return h}});var n=a(27573),s=a(1138),l=a(2366),r=a(8577),d=a(1871),i=a(1804),c=a(87659),o=a(7653),u=a(67762);function h(e){let{currentCategory:t="overview",currentPageTitle:a="Overview"}=e,[h,x]=(0,o.useState)("Nov'26"),[m,y]=(0,o.useState)("All"),[f,p]=(0,o.useState)(null),v=(0,o.useRef)(null);return(0,o.useEffect)(()=>{let e=e=>{v.current&&!v.current.contains(e.target)&&p(null)},t=e=>{"Escape"===e.key&&p(null)};return document.addEventListener("mousedown",e),document.addEventListener("keydown",t),()=>{document.removeEventListener("mousedown",e),document.removeEventListener("keydown",t)}},[]),(0,n.jsxs)(n.Fragment,{children:[(0,n.jsx)(u.A,{activeView:"welcome",currentModule:"employee",activeCategory:t}),(0,n.jsx)("div",{className:"border-b border-[#E2E8F0] bg-white px-4 py-2 sm:px-6 select-none z-30 relative",children:(0,n.jsxs)("div",{className:"flex flex-wrap items-center justify-between gap-4",children:[(0,n.jsxs)("div",{className:"flex items-center gap-4",children:[(0,n.jsxs)("div",{className:"flex items-center gap-1.5 text-xs text-slate-500",children:[(0,n.jsxs)(c.default,{href:"/admin",className:"text-[#0284C7] hover:underline font-normal flex items-center gap-1",children:[(0,n.jsx)("span",{className:"w-1.5 h-1.5 rounded-full bg-[#00A389]"}),"Home"]}),(0,n.jsx)(s.Z,{className:"h-3 w-3 text-slate-400"}),(0,n.jsx)(c.default,{href:"/admin/employee/main/overview",className:"text-[#0284C7] hover:underline font-normal",children:"Employee"}),a&&"Overview"!==a&&(0,n.jsxs)(n.Fragment,{children:[(0,n.jsx)(s.Z,{className:"h-3 w-3 text-slate-400"}),(0,n.jsx)("span",{className:"font-medium text-slate-800",children:a})]})]}),(0,n.jsxs)("div",{className:"hidden md:flex items-center gap-1 text-xs relative",ref:v,children:[(0,n.jsx)(c.default,{href:"/admin/employee/main/overview",className:"rounded-full px-3 py-1 font-semibold transition ".concat("overview"===t?"bg-[#E6FFFA] text-[#0D9488] border border-[#38B2AC]":"text-slate-600 hover:bg-slate-100"),children:"Employee"}),["main","information","admin","setup"].map(e=>{let a=u.U[e];if(!a)return null;let s=t===e,r=f===e;return(0,n.jsxs)("div",{className:"relative",onMouseEnter:()=>p(e),children:[(0,n.jsxs)("button",{type:"button",onClick:()=>p(t=>t===e?null:e),className:"flex items-center gap-1 rounded-md px-2.5 py-1 text-xs transition ".concat(r||s?"font-semibold text-[#0D9488] bg-[#E6FFFA]":"text-slate-600 hover:bg-slate-100 hover:text-slate-900"),children:[a.label,(0,n.jsx)(l.Z,{className:"h-3 w-3 transition-transform duration-150 ".concat(r?"rotate-180 text-[#0D9488]":"text-slate-400")})]}),r&&(0,n.jsxs)("div",{className:"absolute left-0 top-full mt-1.5 z-50 w-56 rounded-md border border-[#E2E8F0] bg-white py-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.1)] max-h-[380px] overflow-y-auto animate-in fade-in-50 zoom-in-95 duration-100",onMouseEnter:()=>p(e),onMouseLeave:()=>p(null),children:[(0,n.jsx)("div",{className:"px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1 mb-1",children:a.label}),a.items.map(e=>(0,n.jsxs)(c.default,{href:e.href,onClick:()=>p(null),className:"flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-[#F0FDF4] hover:text-[#0D9488] transition group",children:[(0,n.jsx)("div",{className:"w-1 h-1 rounded-full bg-[#00A389] shrink-0 group-hover:scale-125 transition-transform"}),(0,n.jsx)("span",{className:"truncate group-hover:translate-x-0.5 transition-transform",children:e.label})]},e.label))]})]},e)})]})]}),(0,n.jsxs)("div",{className:"hidden sm:flex items-center gap-3 text-xs",children:[(0,n.jsxs)("div",{className:"flex items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-slate-700 shadow-2xs",children:[(0,n.jsx)(r.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,n.jsx)("span",{children:"Payroll Month:"}),(0,n.jsx)("span",{className:"font-semibold text-slate-900",children:h}),(0,n.jsx)(l.Z,{className:"h-3 w-3 text-slate-400 ml-1"})]}),(0,n.jsxs)("div",{className:"flex items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-slate-700 shadow-2xs",children:[(0,n.jsx)(d.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,n.jsx)("span",{className:"font-semibold text-slate-900",children:m}),(0,n.jsx)(l.Z,{className:"h-3 w-3 text-slate-400 ml-1"})]}),(0,n.jsx)("button",{title:"Recent History",type:"button",className:"flex h-7 w-7 items-center justify-center rounded border border-[#CBD5E1] bg-white text-slate-600 hover:bg-slate-50 shadow-2xs",children:(0,n.jsx)(i.Z,{className:"h-3.5 w-3.5"})})]})]})})]})}},51284:function(e,t,a){a.d(t,{u:function(){return o}});var n=a(27573),s=a(14716),l=a(24114),r=a(46095),d=a(77631),i=a(67754),c=a(96786);function o(e){var t;let{title:a,description:o}=e,u=(0,i.useSearchParams)().get("id"),{current:h,workspaces:x}=(0,s.c)(),m=null!=h?h:null===(t=x[0])||void 0===t?void 0:t._id,y=(0,r.aM)(l.hi.employees.list,m?{workspaceId:m}:"skip"),f=(null!=y?y:[]).find(e=>e._id===u)||(null==y?void 0:y[0]);return(0,n.jsxs)("div",{className:"flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800",children:[(0,n.jsx)(c.u,{currentCategory:"information",currentPageTitle:a}),(0,n.jsxs)("div",{className:"mx-4 sm:mx-8 mt-4 space-y-4 pb-12",children:[(0,n.jsxs)("div",{className:"rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs",children:[(0,n.jsx)("h2",{className:"text-base font-bold text-slate-900",children:a}),(0,n.jsxs)("p",{className:"text-xs text-slate-500 mt-0.5",children:[o," for ",null==f?void 0:f.firstName," ",(null==f?void 0:f.lastName)||""," (",(null==f?void 0:f.employeeIdNumber)||"EMP-001",")"]})]}),(0,n.jsxs)("div",{className:"rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-2xs text-center",children:[(0,n.jsx)("div",{className:"mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 border border-slate-200 text-slate-400 mb-3",children:(0,n.jsx)(d.Z,{className:"h-6 w-6 text-sky-600"})}),(0,n.jsx)("h3",{className:"text-sm font-semibold text-slate-800",children:"Verified Employee Records"}),(0,n.jsx)("p",{className:"text-xs text-slate-500 max-w-md mx-auto mt-1",children:"Official record entries are synchronized with organization master compliance records. All changes are logged into the audit ledger."}),(0,n.jsx)("div",{className:"mt-6 border-t border-slate-100 pt-4 max-w-xl mx-auto text-left",children:(0,n.jsxs)("div",{className:"grid grid-cols-2 gap-4 text-xs",children:[(0,n.jsxs)("div",{children:[(0,n.jsx)("span",{className:"text-slate-400 block mb-0.5",children:"Record Type"}),(0,n.jsx)("span",{className:"font-semibold text-slate-800",children:a})]}),(0,n.jsxs)("div",{children:[(0,n.jsx)("span",{className:"text-slate-400 block mb-0.5",children:"Status"}),(0,n.jsx)("span",{className:"font-semibold text-emerald-600",children:"Active & Compliant"})]}),(0,n.jsxs)("div",{children:[(0,n.jsx)("span",{className:"text-slate-400 block mb-0.5",children:"Last Verified"}),(0,n.jsx)("span",{className:"font-medium text-slate-700",children:"01-Nov-2026"})]}),(0,n.jsxs)("div",{children:[(0,n.jsx)("span",{className:"text-slate-400 block mb-0.5",children:"Managed By"}),(0,n.jsx)("span",{className:"font-medium text-slate-700",children:"HR Operations"})]})]})})]})]})]})}},66398:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("CalendarCheck",[["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M16 2v4",key:"4m81vk"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2",key:"1hopcy"}],["path",{d:"M3 10h18",key:"8toen8"}],["path",{d:"m9 16 2 2 4-4",key:"19s6y9"}]])},8577:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("Calendar",[["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M16 2v4",key:"4m81vk"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2",key:"1hopcy"}],["path",{d:"M3 10h18",key:"8toen8"}]])},6741:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("ChartColumn",[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16",key:"c24i48"}],["path",{d:"M18 17V9",key:"2bz60n"}],["path",{d:"M13 17V5",key:"1frdt8"}],["path",{d:"M8 17v-3",key:"17ska0"}]])},2366:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]])},1138:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("ChevronRight",[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]])},89274:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("ChevronUp",[["path",{d:"m18 15-6-6-6 6",key:"153udz"}]])},1804:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("Clock",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["polyline",{points:"12 6 12 12 16 14",key:"68esgv"}]])},66424:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("CreditCard",[["rect",{width:"20",height:"14",x:"2",y:"5",rx:"2",key:"ynyp8z"}],["line",{x1:"2",x2:"22",y1:"10",y2:"10",key:"1b3vmo"}]])},77631:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("FileText",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M10 9H8",key:"b1mrlr"}],["path",{d:"M16 13H8",key:"t4e002"}],["path",{d:"M16 17H8",key:"z1uh3a"}]])},99517:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("GitPullRequest",[["circle",{cx:"18",cy:"18",r:"3",key:"1xkwt0"}],["circle",{cx:"6",cy:"6",r:"3",key:"1lh9wr"}],["path",{d:"M13 6h3a2 2 0 0 1 2 2v7",key:"1yeb86"}],["line",{x1:"6",x2:"6",y1:"9",y2:"21",key:"rroup"}]])},47775:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("HeartHandshake",[["path",{d:"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",key:"c3ymky"}],["path",{d:"M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66",key:"4oyue0"}],["path",{d:"m18 15-2-2",key:"60u0ii"}],["path",{d:"m15 18-2-2",key:"6p76be"}]])},48333:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("House",[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"1d0kgt"}]])},55792:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("KeyRound",[["path",{d:"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",key:"1s6t7t"}],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor",key:"w0ekpg"}]])},71071:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("Lock",[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]])},21999:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("LogOut",[["path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",key:"1uf3rs"}],["polyline",{points:"16 17 21 12 16 7",key:"1gabdz"}],["line",{x1:"21",x2:"9",y1:"12",y2:"12",key:"1uyos4"}]])},16738:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("Search",[["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}],["path",{d:"m21 21-4.3-4.3",key:"1qie3q"}]])},24847:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("Server",[["rect",{width:"20",height:"8",x:"2",y:"2",rx:"2",ry:"2",key:"ngkwjq"}],["rect",{width:"20",height:"8",x:"2",y:"14",rx:"2",ry:"2",key:"iecqi9"}],["line",{x1:"6",x2:"6.01",y1:"6",y2:"6",key:"16zg32"}],["line",{x1:"6",x2:"6.01",y1:"18",y2:"18",key:"nzw8ys"}]])},36898:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("Settings",[["path",{d:"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",key:"1qme2f"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]])},73122:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("ShieldAlert",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]])},35325:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("Sparkles",[["path",{d:"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",key:"4pj2yx"}],["path",{d:"M20 3v4",key:"1olli1"}],["path",{d:"M22 5h-4",key:"1gvqau"}],["path",{d:"M4 17v2",key:"vumght"}],["path",{d:"M5 18H3",key:"zchphs"}]])},91535:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("User",[["path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2",key:"975kel"}],["circle",{cx:"12",cy:"7",r:"4",key:"17ys0d"}]])},1871:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("Users",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["path",{d:"M16 3.13a4 4 0 0 1 0 7.75",key:"1da9ce"}]])},87659:function(e,t,a){a.d(t,{default:function(){return s.a}});var n=a(65469),s=a.n(n)}}]);