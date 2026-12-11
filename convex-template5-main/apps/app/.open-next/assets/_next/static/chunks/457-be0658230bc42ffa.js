!function(){try{var e="undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{},t=(new e.Error).stack;t&&(e._sentryDebugIds=e._sentryDebugIds||{},e._sentryDebugIds[t]="bed1c9ac-0847-4434-8902-c0e3dc316682",e._sentryDebugIdIdentifier="sentry-dbid-bed1c9ac-0847-4434-8902-c0e3dc316682")}catch(e){}}();"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[457],{39927:function(e,t,a){a.d(t,{H:function(){return h}});var n=a(27573),l=a(2366),r=a(8577),s=a(1871),o=a(43011),i=a(87659),c=a(7653),d=a(67762);function h(e){let{currentCategory:t="overview",currentPageTitle:a="Leave Overview"}=e,[h,u]=(0,c.useState)("Nov'26"),[y,x]=(0,c.useState)("All"),[v,p]=(0,c.useState)(null),f=(0,c.useRef)(null);return(0,c.useEffect)(()=>{let e=e=>{f.current&&!f.current.contains(e.target)&&p(null)},t=e=>{"Escape"===e.key&&p(null)};return document.addEventListener("mousedown",e),document.addEventListener("keydown",t),()=>{document.removeEventListener("mousedown",e),document.removeEventListener("keydown",t)}},[]),(0,n.jsxs)("div",{className:"w-full bg-white shadow-2xs sticky top-0 z-40",children:[(0,n.jsx)(d.A,{children:(0,n.jsxs)("div",{className:"flex items-center space-x-2 sm:space-x-4 shrink-0",ref:f,children:[(0,n.jsx)(i.default,{href:"/admin/leave/overview",className:"flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#6B21A8] hover:bg-[#E9D5FF] transition-colors",children:(0,n.jsx)("span",{children:"Workforce Management"})}),(0,n.jsxs)("div",{className:"relative",children:[(0,n.jsxs)("button",{type:"button",onClick:()=>p("leave"===v?null:"leave"),className:"flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ".concat("leave"===t||"leave"===v?"bg-slate-100 text-slate-900":"text-slate-600 hover:bg-slate-50 hover:text-slate-900"),children:[(0,n.jsx)("span",{children:"Leave"}),(0,n.jsx)(l.Z,{className:"h-3 w-3 opacity-60"})]}),"leave"===v&&(0,n.jsx)("div",{className:"absolute left-0 mt-1.5 w-52 rounded-md border border-[#E2E8F0] bg-white py-1 shadow-lg z-50",children:[{label:"Leave Calendar",href:"/admin/leave/leave-calendar"},{label:"Employee Leave",href:"/admin/leave/employee-leave"},{label:"Leave Granter",href:"/admin/leave/leave-granter"},{label:"Year End Process",href:"/admin/leave/year-end-process"},{label:"Leave Recalculator",href:"/admin/leave/leave-recalculator"}].map(e=>(0,n.jsx)(i.default,{href:e.href,onClick:()=>p(null),className:"block px-4 py-2 text-xs font-normal text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors",children:e.label},e.href))})]}),(0,n.jsxs)("div",{className:"relative",children:[(0,n.jsxs)("button",{type:"button",onClick:()=>p("admin-tools"===v?null:"admin-tools"),className:"flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ".concat("admin-tools"===t||"admin-tools"===v?"bg-slate-100 text-slate-900":"text-slate-600 hover:bg-slate-50 hover:text-slate-900"),children:[(0,n.jsx)("span",{children:"Admin Tools"}),(0,n.jsx)(l.Z,{className:"h-3 w-3 opacity-60"})]}),"admin-tools"===v&&(0,n.jsx)("div",{className:"absolute left-0 mt-1.5 w-56 rounded-md border border-[#E2E8F0] bg-white py-1 shadow-lg z-50",children:[{label:"Holiday List",href:"/admin/leave/holiday-list"},{label:"Weekend Override",href:"/admin/leave/weekend-override"},{label:"Employee Week Days",href:"/admin/leave/employee-week-days"},{label:"Leave Type Reviewer",href:"/admin/leave/leave-type-reviewer"}].map(e=>(0,n.jsx)(i.default,{href:e.href,onClick:()=>p(null),className:"block px-4 py-2 text-xs font-normal text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors",children:e.label},e.href))})]})]})}),(0,n.jsxs)("div",{className:"flex h-11 items-center justify-between px-4 sm:px-6 bg-white border-b border-[#E2E8F0]",children:[(0,n.jsxs)("div",{className:"flex items-center gap-1.5 text-xs text-slate-500 font-normal",children:[(0,n.jsx)(i.default,{href:"/admin",className:"hover:text-slate-800 transition-colors",children:"Home"}),(0,n.jsx)("span",{children:">"}),(0,n.jsx)("span",{className:"font-medium text-slate-700",children:"Workforce Management"})]}),(0,n.jsxs)("div",{className:"flex items-center gap-2.5 sm:gap-3",children:[(0,n.jsxs)("div",{className:"flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs shadow-2xs hover:border-slate-400 transition-colors",children:[(0,n.jsx)(r.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,n.jsx)("span",{className:"text-slate-500 font-normal",children:"Payroll Month:"}),(0,n.jsxs)("select",{value:h,onChange:e=>u(e.target.value),"aria-label":"Payroll Month",className:"bg-transparent font-medium text-slate-800 outline-none cursor-pointer",children:[(0,n.jsx)("option",{value:"Nov'26",children:"Nov'26"}),(0,n.jsx)("option",{value:"Oct'26",children:"Oct'26"}),(0,n.jsx)("option",{value:"Sep'26",children:"Sep'26"})]}),(0,n.jsx)(l.Z,{className:"h-3 w-3 text-slate-400 pointer-events-none"})]}),(0,n.jsxs)("div",{className:"flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs shadow-2xs hover:border-slate-400 transition-colors",children:[(0,n.jsx)(s.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,n.jsxs)("select",{value:y,onChange:e=>x(e.target.value),"aria-label":"Employee Filter",className:"bg-transparent font-medium text-slate-800 outline-none cursor-pointer",children:[(0,n.jsx)("option",{value:"All",children:"All"}),(0,n.jsx)("option",{value:"Engineering",children:"Engineering"}),(0,n.jsx)("option",{value:"HR",children:"Human Resources"}),(0,n.jsx)("option",{value:"Sales",children:"Sales"})]}),(0,n.jsx)(l.Z,{className:"h-3 w-3 text-slate-400 pointer-events-none"})]}),(0,n.jsx)("button",{type:"button",title:"Recent Activity","aria-label":"Recent Activity",className:"flex h-7 w-7 items-center justify-center rounded border border-[#CBD5E0] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition active:scale-95 shadow-2xs",children:(0,n.jsx)(o.Z,{className:"h-3.5 w-3.5 text-slate-600"})})]})]})]})}},66398:function(e,t,a){a.d(t,{Z:function(){return n}});/**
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
 */let n=(0,a(59565).Z)("ChevronUp",[["path",{d:"m18 15-6-6-6 6",key:"153udz"}]])},66424:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("CreditCard",[["rect",{width:"20",height:"14",x:"2",y:"5",rx:"2",key:"ynyp8z"}],["line",{x1:"2",x2:"22",y1:"10",y2:"10",key:"1b3vmo"}]])},99517:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("GitPullRequest",[["circle",{cx:"18",cy:"18",r:"3",key:"1xkwt0"}],["circle",{cx:"6",cy:"6",r:"3",key:"1lh9wr"}],["path",{d:"M13 6h3a2 2 0 0 1 2 2v7",key:"1yeb86"}],["line",{x1:"6",x2:"6",y1:"9",y2:"21",key:"rroup"}]])},47775:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("HeartHandshake",[["path",{d:"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",key:"c3ymky"}],["path",{d:"M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66",key:"4oyue0"}],["path",{d:"m18 15-2-2",key:"60u0ii"}],["path",{d:"m15 18-2-2",key:"6p76be"}]])},43011:function(e,t,a){a.d(t,{Z:function(){return n}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let n=(0,a(59565).Z)("History",[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}],["path",{d:"M12 7v5l4 2",key:"1fdv2h"}]])},48333:function(e,t,a){a.d(t,{Z:function(){return n}});/**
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
 */let n=(0,a(59565).Z)("Users",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["path",{d:"M16 3.13a4 4 0 0 1 0 7.75",key:"1da9ce"}]])},87659:function(e,t,a){a.d(t,{default:function(){return l.a}});var n=a(65469),l=a.n(n)}}]);