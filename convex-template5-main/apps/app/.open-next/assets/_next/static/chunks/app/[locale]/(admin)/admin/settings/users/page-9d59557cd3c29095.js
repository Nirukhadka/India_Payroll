!function(){try{var e="undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{},t=(new e.Error).stack;t&&(e._sentryDebugIds=e._sentryDebugIds||{},e._sentryDebugIds[t]="cc181270-c0ae-48dc-94bb-c69570b366af",e._sentryDebugIdIdentifier="sentry-dbid-cc181270-c0ae-48dc-94bb-c69570b366af")}catch(e){}}(),(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[6485],{46285:function(e,t,a){Promise.resolve().then(a.bind(a,83515))},83515:function(e,t,a){"use strict";a.r(t),a.d(t,{default:function(){return u}});var s=a(27573),n=a(24114),l=a(46095),r=a(39135),i=a(73122),c=a(16738),d=a(7653),o=a(67762);function u(){let e=(0,l.aM)(n.hi.users.getUser),t=(null==e?void 0:e.role)==="admin",[a,u]=(0,d.useState)(""),[x,h]=(0,d.useState)("all"),m=[{id:"1",name:"Dev Administrator",email:"dev@victorchasex.com",role:"admin",status:"active",lastLogin:"Today, 20:45 IST"},{id:"2",name:"Javeria HR",email:"javeria@victorchasex.com",role:"hr",status:"active",lastLogin:"Today, 18:30 IST"},{id:"3",name:"Vikram Engineer",email:"vikram@victorchasex.com",role:"member",status:"active",lastLogin:"Yesterday"},{id:"4",name:"Ananya Finance",email:"ananya@victorchasex.com",role:"payroll_admin",status:"active",lastLogin:"2 days ago"},{id:"5",name:"Rahul Contractor",email:"rahul@victorchasex.com",role:"member",status:"inactive",lastLogin:"15 days ago"}].filter(e=>{let t=e.name.toLowerCase().includes(a.toLowerCase())||e.email.toLowerCase().includes(a.toLowerCase()),s="all"===x||e.role===x;return t&&s});return(0,s.jsxs)("div",{className:"min-h-screen w-full bg-[#F8FAFC] text-slate-800 antialiased select-none pb-20",children:[(0,s.jsx)(o.A,{}),(0,s.jsxs)("main",{className:"mx-auto max-w-5xl px-6 py-8",children:[(0,s.jsxs)("div",{className:"mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4",children:[(0,s.jsxs)("div",{children:[(0,s.jsxs)("div",{className:"flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1",children:[(0,s.jsx)("span",{children:"Settings"}),(0,s.jsx)("span",{children:">"}),(0,s.jsx)("span",{className:"text-slate-800",children:"User Administration"})]}),(0,s.jsx)("h1",{className:"text-xl font-black text-slate-900 tracking-tight",children:"User Administration"}),(0,s.jsx)("p",{className:"text-xs text-slate-500",children:"Manage organization members, assign role permissions, and control active portal access."})]}),t&&(0,s.jsxs)("button",{type:"button",onClick:()=>alert("Invite Member modal"),className:"flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition",children:[(0,s.jsx)(r.Z,{className:"h-4 w-4"}),(0,s.jsx)("span",{children:"Invite New User"})]})]}),t?(0,s.jsxs)("div",{className:"rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden",children:[(0,s.jsxs)("div",{className:"p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3",children:[(0,s.jsxs)("div",{className:"relative flex-1 max-w-sm",children:[(0,s.jsx)(c.Z,{className:"absolute left-3.5 top-2.5 h-3.5 w-3.5 text-slate-400"}),(0,s.jsx)("input",{type:"text",value:a,onChange:e=>u(e.target.value),placeholder:"Search user by name or email...",className:"w-full rounded-xl border border-slate-200 pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"})]}),(0,s.jsxs)("div",{className:"flex items-center gap-2 text-xs font-semibold text-slate-600",children:[(0,s.jsx)("span",{children:"Filter Role:"}),(0,s.jsxs)("select",{value:x,onChange:e=>h(e.target.value),className:"rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 focus:outline-none",children:[(0,s.jsx)("option",{value:"all",children:"All Roles"}),(0,s.jsx)("option",{value:"admin",children:"Admin"}),(0,s.jsx)("option",{value:"hr",children:"HR"}),(0,s.jsx)("option",{value:"payroll_admin",children:"Payroll Admin"}),(0,s.jsx)("option",{value:"member",children:"Member"})]})]})]}),(0,s.jsx)("div",{className:"overflow-x-auto",children:(0,s.jsxs)("table",{className:"w-full text-left text-xs",children:[(0,s.jsx)("thead",{className:"bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100",children:(0,s.jsxs)("tr",{children:[(0,s.jsx)("th",{className:"px-6 py-3",children:"User"}),(0,s.jsx)("th",{className:"px-6 py-3",children:"Role"}),(0,s.jsx)("th",{className:"px-6 py-3",children:"Status"}),(0,s.jsx)("th",{className:"px-6 py-3",children:"Last Active"}),(0,s.jsx)("th",{className:"px-6 py-3 text-right",children:"Actions"})]})}),(0,s.jsx)("tbody",{className:"divide-y divide-slate-100",children:m.map(e=>(0,s.jsxs)("tr",{className:"hover:bg-slate-50/70 transition",children:[(0,s.jsx)("td",{className:"px-6 py-3.5",children:(0,s.jsxs)("div",{className:"flex items-center gap-3",children:[(0,s.jsx)("div",{className:"flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700",children:e.name.charAt(0)}),(0,s.jsxs)("div",{children:[(0,s.jsx)("div",{className:"font-bold text-slate-900",children:e.name}),(0,s.jsx)("div",{className:"text-[11px] text-slate-400",children:e.email})]})]})}),(0,s.jsx)("td",{className:"px-6 py-3.5",children:(0,s.jsx)("span",{className:"inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ".concat("admin"===e.role?"bg-purple-100 text-purple-700":"hr"===e.role?"bg-blue-100 text-blue-700":"bg-slate-100 text-slate-700"),children:e.role.replace("_"," ")})}),(0,s.jsx)("td",{className:"px-6 py-3.5",children:(0,s.jsxs)("span",{className:"inline-flex items-center gap-1 text-[11px] font-bold ".concat("active"===e.status?"text-emerald-600":"text-slate-400"),children:[(0,s.jsx)("span",{className:"h-1.5 w-1.5 rounded-full ".concat("active"===e.status?"bg-emerald-500":"bg-slate-300")}),(0,s.jsx)("span",{className:"capitalize",children:e.status})]})}),(0,s.jsx)("td",{className:"px-6 py-3.5 text-slate-500 text-[11px]",children:e.lastLogin}),(0,s.jsx)("td",{className:"px-6 py-3.5 text-right",children:(0,s.jsx)("button",{type:"button",onClick:()=>alert("Edit permissions for ".concat(e.name)),className:"font-bold text-blue-600 hover:text-blue-800 text-[11px]",children:"Edit Role"})})]},e.id))})]})})]}):(0,s.jsxs)("div",{className:"rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center max-w-lg mx-auto",children:[(0,s.jsx)(i.Z,{className:"mx-auto h-10 w-10 text-amber-600 mb-3"}),(0,s.jsx)("h3",{className:"text-base font-bold text-amber-900 mb-1",children:"Restricted Administrative Area"}),(0,s.jsx)("p",{className:"text-xs text-amber-700",children:"You do not have administrative privileges to manage user roles and organizational permissions. Contact your workspace administrator for access."})]})]})]})}},66398:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("CalendarCheck",[["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M16 2v4",key:"4m81vk"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2",key:"1hopcy"}],["path",{d:"M3 10h18",key:"8toen8"}],["path",{d:"m9 16 2 2 4-4",key:"19s6y9"}]])},6741:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("ChartColumn",[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16",key:"c24i48"}],["path",{d:"M18 17V9",key:"2bz60n"}],["path",{d:"M13 17V5",key:"1frdt8"}],["path",{d:"M8 17v-3",key:"17ska0"}]])},2366:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]])},1138:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("ChevronRight",[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]])},89274:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("ChevronUp",[["path",{d:"m18 15-6-6-6 6",key:"153udz"}]])},66424:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("CreditCard",[["rect",{width:"20",height:"14",x:"2",y:"5",rx:"2",key:"ynyp8z"}],["line",{x1:"2",x2:"22",y1:"10",y2:"10",key:"1b3vmo"}]])},99517:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("GitPullRequest",[["circle",{cx:"18",cy:"18",r:"3",key:"1xkwt0"}],["circle",{cx:"6",cy:"6",r:"3",key:"1lh9wr"}],["path",{d:"M13 6h3a2 2 0 0 1 2 2v7",key:"1yeb86"}],["line",{x1:"6",x2:"6",y1:"9",y2:"21",key:"rroup"}]])},47775:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("HeartHandshake",[["path",{d:"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",key:"c3ymky"}],["path",{d:"M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66",key:"4oyue0"}],["path",{d:"m18 15-2-2",key:"60u0ii"}],["path",{d:"m15 18-2-2",key:"6p76be"}]])},48333:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("House",[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"1d0kgt"}]])},55792:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("KeyRound",[["path",{d:"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",key:"1s6t7t"}],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor",key:"w0ekpg"}]])},71071:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("Lock",[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]])},21999:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("LogOut",[["path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",key:"1uf3rs"}],["polyline",{points:"16 17 21 12 16 7",key:"1gabdz"}],["line",{x1:"21",x2:"9",y1:"12",y2:"12",key:"1uyos4"}]])},39135:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("Plus",[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]])},16738:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("Search",[["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}],["path",{d:"m21 21-4.3-4.3",key:"1qie3q"}]])},24847:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("Server",[["rect",{width:"20",height:"8",x:"2",y:"2",rx:"2",ry:"2",key:"ngkwjq"}],["rect",{width:"20",height:"8",x:"2",y:"14",rx:"2",ry:"2",key:"iecqi9"}],["line",{x1:"6",x2:"6.01",y1:"6",y2:"6",key:"16zg32"}],["line",{x1:"6",x2:"6.01",y1:"18",y2:"18",key:"nzw8ys"}]])},36898:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("Settings",[["path",{d:"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",key:"1qme2f"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]])},73122:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("ShieldAlert",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]])},35325:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("Sparkles",[["path",{d:"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",key:"4pj2yx"}],["path",{d:"M20 3v4",key:"1olli1"}],["path",{d:"M22 5h-4",key:"1gvqau"}],["path",{d:"M4 17v2",key:"vumght"}],["path",{d:"M5 18H3",key:"zchphs"}]])},91535:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("User",[["path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2",key:"975kel"}],["circle",{cx:"12",cy:"7",r:"4",key:"17ys0d"}]])},1871:function(e,t,a){"use strict";a.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,a(59565).Z)("Users",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["path",{d:"M16 3.13a4 4 0 0 1 0 7.75",key:"1da9ce"}]])},87659:function(e,t,a){"use strict";a.d(t,{default:function(){return n.a}});var s=a(65469),n=a.n(s)}},function(e){e.O(0,[6095,3031,5469,8958,7762,1293,3045,1744],function(){return e(e.s=46285)}),_N_E=e.O()}]);