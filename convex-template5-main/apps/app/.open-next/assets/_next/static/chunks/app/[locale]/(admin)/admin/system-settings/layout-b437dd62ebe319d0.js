!function(){try{var e="undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{},t=(new e.Error).stack;t&&(e._sentryDebugIds=e._sentryDebugIds||{},e._sentryDebugIds[t]="f050b037-5b2a-45e6-a437-421f42fa62f4",e._sentryDebugIdIdentifier="sentry-dbid-f050b037-5b2a-45e6-a437-421f42fa62f4")}catch(e){}}(),(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[7408],{4641:function(e,t,n){Promise.resolve().then(n.bind(n,51633))},51633:function(e,t,n){"use strict";n.r(t),n.d(t,{default:function(){return y}});var s=n(27573),l=n(67754),a=n(2366),i=n(8577),r=n(1871),o=n(43011),c=n(87659),d=n(7653),u=n(67762);function m(e){let{currentCategory:t="General",currentPageTitle:n="Company Settings",onHelpToggle:m,isHelpOpen:y=!0}=e,h=(0,l.usePathname)(),[p,f]=(0,d.useState)("Nov'26"),[x,g]=(0,d.useState)("All"),[v,b]=(0,d.useState)(null),k=(0,d.useRef)(null);return(0,d.useEffect)(()=>{let e=e=>{k.current&&!k.current.contains(e.target)&&b(null)},t=e=>{"Escape"===e.key&&b(null)};return document.addEventListener("mousedown",e),document.addEventListener("keydown",t),()=>{document.removeEventListener("mousedown",e),document.removeEventListener("keydown",t)}},[]),(0,s.jsxs)("div",{className:"w-full bg-white shadow-2xs sticky top-0 z-40 select-none",children:[(0,s.jsx)(u.A,{children:(0,s.jsxs)("div",{className:"flex items-center gap-0.5 sm:gap-1.5 shrink-0",ref:k,children:[(0,s.jsx)(c.default,{href:"/admin/system-settings",className:"flex items-center px-2 py-1 text-xs font-medium text-slate-800 hover:text-blue-600 transition-colors shrink-0",children:(0,s.jsx)("span",{children:"System Settings"})}),Object.entries({general:{label:"General",items:[{label:"Company Settings",href:"/admin/system-settings/general/company-info"},{label:"General Options",href:"/admin/system-settings/general/preferences"},{label:"List of Values",href:"/admin/system-settings/general/lov"},{label:"Bank Branch",href:"/admin/system-settings/general/bank-branch"},{label:"Company Bank Details",href:"/admin/system-settings/general/company-bank"},{label:"States",href:"/admin/system-settings/general/state"}]},employee:{label:"Employee",items:[{label:"Employee Hub",href:"/admin/system-settings/employee"},{label:"Employee Options",href:"/admin/system-settings/employee/preferences"},{label:"Employee No Series",href:"/admin/system-settings/employee/emp-no-series"},{label:"Category Group",href:"/admin/system-settings/employee/transitiongroup"},{label:"Employee Positions",href:"/admin/system-settings/employee/positions"},{label:"Leaving Reasons",href:"/admin/system-settings/employee/leaving-reason"},{label:"Asset Group Settings",href:"/admin/system-settings/employee/asset-group-settings"},{label:"Employee Directory Config",href:"/admin/system-settings/employee/dirconfig"}]},payroll:{label:"Payroll",items:[{label:"Payroll Options",href:"/admin/system-settings/payroll/preferences"},{label:"Statutory Settings",href:"/admin/system-settings/payroll/preferences"},{label:"FBP Policy Setup",href:"/admin/system-settings/payroll/preferences"}]},incomeTax:{label:"Income Tax",items:[{label:"Income Tax Options",href:"/admin/system-settings/income-tax/preferences"},{label:"Tax Slabs",href:"/admin/system-settings/income-tax/preferences"},{label:"IT Declarations Master",href:"/admin/system-settings/income-tax/preferences"}]},leave:{label:"Leave",items:[{label:"Leave Options",href:"/admin/system-settings/leave/preferences"},{label:"Leave Scheme",href:"/admin/system-settings/leave/preferences"},{label:"Weekend Policy",href:"/admin/system-settings/leave/preferences"}]},integrations:{label:"Integrations",items:[{label:"Event Notifications",href:"/admin/system-settings/integrations"},{label:"Outgoing Webhooks",href:"/admin/system-settings/integrations"}]},more:{label:"More",items:[{label:"Attendance Policy",href:"/admin/system-settings/leave/preferences"},{label:"Claims & Reimbursements",href:"/admin/system-settings/payroll/preferences"},{label:"Mail Event Handlers",href:"/admin/system-settings/general/preferences"}]}}).map(e=>{let[t,n]=e,l=v===t,i="general"===t&&(null==h?void 0:h.includes("/system-settings/general"))||"employee"===t&&(null==h?void 0:h.includes("/system-settings/employee"))||"payroll"===t&&(null==h?void 0:h.includes("/system-settings/payroll"))||"incomeTax"===t&&(null==h?void 0:h.includes("/system-settings/income-tax"))||"leave"===t&&(null==h?void 0:h.includes("/system-settings/leave"))||"integrations"===t&&(null==h?void 0:h.includes("/system-settings/integrations"))||"more"===t&&(null==h?void 0:h.includes("/system-settings/more"));return(0,s.jsxs)("div",{className:"relative",children:[(0,s.jsxs)("button",{type:"button",onClick:()=>b(l?null:t),className:"flex items-center gap-1 px-2 py-1 rounded text-xs font-normal transition-colors shrink-0 ".concat(l?"text-[#1877F2] font-semibold":i?"text-[#1877F2] font-medium":"text-[#4A5568] hover:text-[#1A202C] hover:bg-slate-50"),children:[(0,s.jsx)("span",{children:n.label}),(0,s.jsx)(a.Z,{className:"h-3 w-3 text-slate-400 transition-transform duration-150 ".concat(l?"rotate-180 text-[#1877F2]":"")})]}),l&&(0,s.jsx)("div",{className:"absolute left-0 mt-1 w-52 rounded-md border border-slate-200 bg-white py-1 shadow-lg z-50 animate-in fade-in zoom-in-95 duration-100",children:n.items.map(e=>(0,s.jsx)(c.default,{href:e.href,onClick:()=>b(null),className:"block px-3.5 py-1.5 text-xs text-slate-700 hover:bg-sky-50 hover:text-blue-600 transition-colors",children:e.label},e.label))})]},t)})]})}),(0,s.jsxs)("div",{className:"flex h-[42px] items-center justify-between px-4 sm:px-6 border-t border-slate-100 bg-white text-xs",children:[(0,s.jsxs)("div",{className:"flex items-center gap-1.5 text-xs text-slate-600 font-normal",children:[(0,s.jsx)(c.default,{href:"/admin",className:"flex items-center gap-1 text-[#1877F2] hover:underline font-normal",children:(0,s.jsx)("span",{children:"Home"})}),(0,s.jsx)("span",{className:"text-slate-400",children:">"}),(0,s.jsx)("span",{className:"text-slate-700 font-normal",children:n})]}),(0,s.jsxs)("div",{className:"flex items-center gap-2 sm:gap-3",children:[(0,s.jsxs)("div",{className:"flex items-center border border-slate-200 rounded px-2.5 py-0.5 bg-white text-slate-700 hover:border-slate-300 transition-colors",children:[(0,s.jsx)(i.Z,{className:"h-3.5 w-3.5 text-slate-400 mr-1.5 shrink-0"}),(0,s.jsx)("span",{className:"text-slate-500 mr-1 text-xs",children:"Payroll Month:"}),(0,s.jsxs)("select",{value:p,onChange:e=>f(e.target.value),"aria-label":"Payroll Month",className:"bg-transparent font-medium text-slate-800 outline-none cursor-pointer text-xs pr-1 border-0",children:[(0,s.jsx)("option",{value:"Nov'26",children:"Nov'26"}),(0,s.jsx)("option",{value:"Oct'26",children:"Oct'26"}),(0,s.jsx)("option",{value:"Sep'26",children:"Sep'26"})]}),(0,s.jsx)(a.Z,{className:"h-3 w-3 text-slate-400 pointer-events-none -ml-1"})]}),(0,s.jsxs)("div",{className:"flex items-center border border-slate-200 rounded px-2.5 py-0.5 bg-white text-slate-700 hover:border-slate-300 transition-colors",children:[(0,s.jsx)(r.Z,{className:"h-3.5 w-3.5 text-slate-400 mr-1.5 shrink-0"}),(0,s.jsxs)("select",{value:x,onChange:e=>g(e.target.value),"aria-label":"Employee Filter",className:"bg-transparent font-medium text-slate-800 outline-none cursor-pointer text-xs pr-1 border-0",children:[(0,s.jsx)("option",{value:"All",children:"All"}),(0,s.jsx)("option",{value:"Active",children:"Active"}),(0,s.jsx)("option",{value:"Resigned",children:"Resigned"})]}),(0,s.jsx)(a.Z,{className:"h-3 w-3 text-slate-400 pointer-events-none -ml-1"})]}),(0,s.jsx)("button",{type:"button",title:"Recent Activity","aria-label":"Recent Activity",className:"flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors",children:(0,s.jsx)(o.Z,{className:"h-3.5 w-3.5"})})]})]})]})}function y(e){let{children:t}=e,n=(0,l.usePathname)(),a="Company Settings";return(null==n?void 0:n.includes("/general/preferences"))?a="General Options":(null==n?void 0:n.includes("/general/lov"))?a="List of Values":(null==n?void 0:n.includes("/general/bank-branch"))?a="Bank Branch":(null==n?void 0:n.includes("/general/company-bank"))?a="Company Bank Details":(null==n?void 0:n.includes("/general/state"))?a="States":(null==n?void 0:n.includes("/employee/emp-no-series"))?a="Employee No Series":(null==n?void 0:n.includes("/employee/transitiongroup"))?a="Category Group":(null==n?void 0:n.includes("/employee/positions"))?a="Employee Positions":(null==n?void 0:n.includes("/employee/leaving-reason"))?a="Leaving Reasons":(null==n?void 0:n.includes("/employee/asset-group-settings"))?a="Asset Group Settings":(null==n?void 0:n.includes("/employee/dirconfig"))?a="Employee Directory Config":(null==n?void 0:n.includes("/employee/preferences"))?a="Employee Options":(null==n?void 0:n.includes("/employee"))?a="Employee Hub":(null==n?void 0:n.includes("/payroll"))?a="Payroll Options":(null==n?void 0:n.includes("/income-tax"))?a="Income Tax Options":(null==n?void 0:n.includes("/leave"))?a="Leave Options":(null==n?void 0:n.includes("/integrations"))&&(a="Event Notifications"),(0,s.jsxs)("div",{className:"min-h-screen w-full bg-[#F8FAFC] text-slate-800 antialiased select-none pb-20",children:[(0,s.jsx)(m,{currentPageTitle:a}),(0,s.jsx)("main",{className:"mx-auto max-w-7xl px-6 py-6",children:t})]})}},66398:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("CalendarCheck",[["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M16 2v4",key:"4m81vk"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2",key:"1hopcy"}],["path",{d:"M3 10h18",key:"8toen8"}],["path",{d:"m9 16 2 2 4-4",key:"19s6y9"}]])},8577:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("Calendar",[["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M16 2v4",key:"4m81vk"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2",key:"1hopcy"}],["path",{d:"M3 10h18",key:"8toen8"}]])},6741:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("ChartColumn",[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16",key:"c24i48"}],["path",{d:"M18 17V9",key:"2bz60n"}],["path",{d:"M13 17V5",key:"1frdt8"}],["path",{d:"M8 17v-3",key:"17ska0"}]])},2366:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]])},1138:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("ChevronRight",[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]])},89274:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("ChevronUp",[["path",{d:"m18 15-6-6-6 6",key:"153udz"}]])},66424:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("CreditCard",[["rect",{width:"20",height:"14",x:"2",y:"5",rx:"2",key:"ynyp8z"}],["line",{x1:"2",x2:"22",y1:"10",y2:"10",key:"1b3vmo"}]])},99517:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("GitPullRequest",[["circle",{cx:"18",cy:"18",r:"3",key:"1xkwt0"}],["circle",{cx:"6",cy:"6",r:"3",key:"1lh9wr"}],["path",{d:"M13 6h3a2 2 0 0 1 2 2v7",key:"1yeb86"}],["line",{x1:"6",x2:"6",y1:"9",y2:"21",key:"rroup"}]])},47775:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("HeartHandshake",[["path",{d:"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",key:"c3ymky"}],["path",{d:"M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66",key:"4oyue0"}],["path",{d:"m18 15-2-2",key:"60u0ii"}],["path",{d:"m15 18-2-2",key:"6p76be"}]])},43011:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("History",[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}],["path",{d:"M12 7v5l4 2",key:"1fdv2h"}]])},48333:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("House",[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"1d0kgt"}]])},55792:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("KeyRound",[["path",{d:"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",key:"1s6t7t"}],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor",key:"w0ekpg"}]])},71071:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("Lock",[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]])},21999:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("LogOut",[["path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",key:"1uf3rs"}],["polyline",{points:"16 17 21 12 16 7",key:"1gabdz"}],["line",{x1:"21",x2:"9",y1:"12",y2:"12",key:"1uyos4"}]])},16738:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("Search",[["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}],["path",{d:"m21 21-4.3-4.3",key:"1qie3q"}]])},24847:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("Server",[["rect",{width:"20",height:"8",x:"2",y:"2",rx:"2",ry:"2",key:"ngkwjq"}],["rect",{width:"20",height:"8",x:"2",y:"14",rx:"2",ry:"2",key:"iecqi9"}],["line",{x1:"6",x2:"6.01",y1:"6",y2:"6",key:"16zg32"}],["line",{x1:"6",x2:"6.01",y1:"18",y2:"18",key:"nzw8ys"}]])},36898:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("Settings",[["path",{d:"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",key:"1qme2f"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]])},73122:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("ShieldAlert",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]])},35325:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("Sparkles",[["path",{d:"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",key:"4pj2yx"}],["path",{d:"M20 3v4",key:"1olli1"}],["path",{d:"M22 5h-4",key:"1gvqau"}],["path",{d:"M4 17v2",key:"vumght"}],["path",{d:"M5 18H3",key:"zchphs"}]])},91535:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("User",[["path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2",key:"975kel"}],["circle",{cx:"12",cy:"7",r:"4",key:"17ys0d"}]])},1871:function(e,t,n){"use strict";n.d(t,{Z:function(){return s}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let s=(0,n(59565).Z)("Users",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["path",{d:"M16 3.13a4 4 0 0 1 0 7.75",key:"1da9ce"}]])},87659:function(e,t,n){"use strict";n.d(t,{default:function(){return l.a}});var s=n(65469),l=n.n(s)}},function(e){e.O(0,[6095,3031,5469,8958,7762,1293,3045,1744],function(){return e(e.s=4641)}),_N_E=e.O()}]);