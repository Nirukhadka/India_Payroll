!function(){try{var e="undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{},t=(new e.Error).stack;t&&(e._sentryDebugIds=e._sentryDebugIds||{},e._sentryDebugIds[t]="474d7d64-3a95-40b1-9677-6a7d7e4ae9c5",e._sentryDebugIdIdentifier="sentry-dbid-474d7d64-3a95-40b1-9677-6a7d7e4ae9c5")}catch(e){}}(),(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[1328],{36526:function(e,t,s){Promise.resolve().then(s.bind(s,2858))},2858:function(e,t,s){"use strict";s.r(t),s.d(t,{default:function(){return u}});var a=s(27573),r=s(14716),n=s(24114),l=s(46095),i=s(13173),o=s(16738),c=s(74969),d=s(87659),x=s(7653),h=s(66816);function u(){var e;let{current:t,workspaces:s}=(0,r.c)(),u=null!=t?t:null===(e=s[0])||void 0===e?void 0:e._id,[p,m]=(0,x.useState)(""),y=(0,l.aM)(n.hi.reports.listRecentReports,u?{workspaceId:u}:"skip"),f=[{_id:"demo_run_1",reportId:"salary_statement_monthly",reportName:"Salary Statement - Monthly",category:"Payroll Payout",parameters:JSON.stringify({periodMonth:"2026-11",department:"All"}),format:"CSV",status:"completed",rowCount:48,fileSizeKb:14,generatedAt:Date.now()-72e5,generatedByName:"Admin User"},{_id:"demo_run_2",reportId:"pf_monthly_statement",reportName:"PF - Monthly Statement",category:"PF - Provident Fund",parameters:JSON.stringify({periodMonth:"2026-11"}),format:"XLSX",status:"completed",rowCount:45,fileSizeKb:28,generatedAt:Date.now()-18e6,generatedByName:"Admin User"},{_id:"demo_run_3",reportId:"esi_monthly_statement",reportName:"ESI - Monthly Statement",category:"ESI - EMPLOYEES' STATE INSURANCE FUND",parameters:JSON.stringify({periodMonth:"2026-11"}),format:"PDF",status:"completed",rowCount:12,fileSizeKb:64,generatedAt:Date.now()-864e5,generatedByName:"Admin User"}],v=(y&&y.length>0?y:f).filter(e=>e.reportName.toLowerCase().includes(p.toLowerCase())||e.category.toLowerCase().includes(p.toLowerCase())||(e.generatedByName||"").toLowerCase().includes(p.toLowerCase()));return(0,a.jsxs)("div",{className:"flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800",children:[(0,a.jsx)(h.x,{currentPageTitle:"Recent Reports"}),(0,a.jsxs)("div",{className:"mx-4 sm:mx-8 mt-4 space-y-4 pb-16",children:[(0,a.jsxs)("div",{className:"flex items-center gap-1.5 text-xs text-slate-500",children:[(0,a.jsx)(d.default,{href:"/admin",className:"hover:text-slate-800 transition-colors",children:"Home"}),(0,a.jsx)("span",{children:">"}),(0,a.jsx)(d.default,{href:"/admin/reports",className:"hover:text-slate-800 transition-colors text-slate-600",children:"Reports Gallery"}),(0,a.jsx)("span",{children:">"}),(0,a.jsx)("span",{className:"font-semibold text-slate-900",children:"Recent Reports"})]}),(0,a.jsxs)("div",{className:"flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs",children:[(0,a.jsxs)("div",{children:[(0,a.jsx)("h2",{className:"text-base font-bold text-slate-900",children:"Recent Reports History"}),(0,a.jsx)("p",{className:"text-xs text-slate-500 mt-0.5",children:"Review historical report generation jobs, parameters, execution timestamps, row counts, and audit trails."})]}),(0,a.jsx)("div",{className:"flex items-center gap-2",children:(0,a.jsxs)("span",{className:"inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 border border-emerald-200",children:[(0,a.jsx)(i.Z,{className:"h-3.5 w-3.5 text-emerald-600"}),(0,a.jsx)("span",{children:"Convex Audit Ledger Active"})]})})]}),(0,a.jsxs)("div",{className:"flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-lg border border-[#E2E8F0] shadow-2xs",children:[(0,a.jsxs)("div",{className:"relative w-full sm:w-80",children:[(0,a.jsx)(o.Z,{className:"absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400"}),(0,a.jsx)("input",{type:"text",placeholder:"Search by report name, category, or user...",value:p,onChange:e=>m(e.target.value),className:"w-full rounded border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 focus:bg-white transition-all"})]}),(0,a.jsxs)("div",{className:"text-xs text-slate-500",children:["Showing ",v.length," recent executions"]})]}),(0,a.jsx)("div",{className:"overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-2xs",children:0===v.length?(0,a.jsxs)("div",{className:"p-12 text-center",children:[(0,a.jsx)(c.Z,{className:"h-8 w-8 text-slate-300 mx-auto mb-2"}),(0,a.jsx)("h3",{className:"text-sm font-semibold text-slate-800",children:"No report runs recorded"}),(0,a.jsx)("p",{className:"text-xs text-slate-400 mt-1",children:"Generated reports and downloads will automatically appear here with their execution metadata."})]}):(0,a.jsx)("div",{className:"overflow-x-auto",children:(0,a.jsxs)("table",{className:"w-full text-left text-xs border-collapse",children:[(0,a.jsx)("thead",{children:(0,a.jsxs)("tr",{className:"border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500 uppercase tracking-wider",children:[(0,a.jsx)("th",{className:"py-3 px-4",children:"Report Name"}),(0,a.jsx)("th",{className:"py-3 px-4",children:"Category"}),(0,a.jsx)("th",{className:"py-3 px-4",children:"Format"}),(0,a.jsx)("th",{className:"py-3 px-4 text-center",children:"Rows Generated"}),(0,a.jsx)("th",{className:"py-3 px-4",children:"Generated By"}),(0,a.jsx)("th",{className:"py-3 px-4",children:"Execution Time"}),(0,a.jsx)("th",{className:"py-3 px-4 text-right",children:"Status"})]})}),(0,a.jsx)("tbody",{className:"divide-y divide-slate-100 text-slate-700",children:v.map(e=>(0,a.jsxs)("tr",{className:"hover:bg-slate-50/80 transition-colors",children:[(0,a.jsx)("td",{className:"py-3 px-4 font-bold text-slate-900",children:e.reportName}),(0,a.jsx)("td",{className:"py-3 px-4 text-slate-600",children:(0,a.jsx)("span",{className:"bg-slate-100 px-2 py-0.5 rounded text-[11px]",children:e.category})}),(0,a.jsx)("td",{className:"py-3 px-4 font-semibold text-sky-700",children:e.format}),(0,a.jsx)("td",{className:"py-3 px-4 text-center font-bold text-slate-800",children:e.rowCount}),(0,a.jsx)("td",{className:"py-3 px-4 text-slate-600 font-medium",children:e.generatedByName||"Admin"}),(0,a.jsx)("td",{className:"py-3 px-4 text-slate-500",children:new Date(e.generatedAt).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}),(0,a.jsx)("td",{className:"py-3 px-4 text-right",children:(0,a.jsx)("span",{className:"inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200",children:"COMPLETED"})})]},e._id))})]})})})]})]})}},66816:function(e,t,s){"use strict";s.d(t,{x:function(){return u}});var a=s(27573),r=s(2366),n=s(43011),l=s(1804),i=s(8577),o=s(1871),c=s(87659),d=s(67754),x=s(7653),h=s(67762);function u(e){let{currentPageTitle:t="Reports Gallery",onHelpToggle:s,isHelpOpen:u=!0}=e,p=(0,d.usePathname)(),[m,y]=(0,x.useState)(!1),[f,v]=(0,x.useState)("Nov'26"),[b,g]=(0,x.useState)("All"),k=(0,x.useRef)(null);(0,x.useEffect)(()=>{let e=e=>{k.current&&!k.current.contains(e.target)&&y(!1)},t=e=>{"Escape"===e.key&&y(!1)};return document.addEventListener("mousedown",e),document.addEventListener("keydown",t),()=>{document.removeEventListener("mousedown",e),document.removeEventListener("keydown",t)}},[]);let j=null==p?void 0:p.includes("/querybuilder"),N=null==p?void 0:p.includes("/analytics");return(0,a.jsxs)("div",{className:"w-full bg-white shadow-2xs sticky top-0 z-40 select-none",children:[(0,a.jsx)(h.A,{children:(0,a.jsxs)("div",{className:"flex items-center space-x-2 sm:space-x-3 shrink-0",ref:k,children:[(0,a.jsx)(c.default,{href:"/admin/reports",className:"text-xs font-semibold text-slate-800 hover:text-sky-700 px-1 py-1 transition-colors",children:(0,a.jsx)("span",{children:"Reports"})}),(0,a.jsxs)("div",{className:"relative",children:[(0,a.jsxs)("button",{type:"button",onClick:()=>y(e=>!e),className:"flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ".concat(m?"bg-slate-100 text-slate-900":"text-slate-600 hover:bg-slate-50 hover:text-slate-900"),children:[(0,a.jsx)("span",{children:"Reports"}),(0,a.jsx)(r.Z,{className:"h-3 w-3 opacity-60"})]}),m&&(0,a.jsxs)("div",{className:"absolute left-0 mt-1.5 w-48 rounded-md bg-white border border-[#E2E8F0] shadow-lg py-1 z-50 text-xs",onMouseLeave:()=>y(!1),children:[(0,a.jsx)(c.default,{href:"/admin/reports",onClick:()=>y(!1),className:"flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors",children:(0,a.jsx)("span",{children:"Reports Gallery"})}),(0,a.jsxs)(c.default,{href:"/admin/reports/recent",onClick:()=>y(!1),className:"flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors",children:[(0,a.jsx)(n.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,a.jsx)("span",{children:"Recent Reports"})]}),(0,a.jsxs)(c.default,{href:"/reports/payroll-history",onClick:()=>y(!1),className:"flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors",children:[(0,a.jsx)(l.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,a.jsx)("span",{children:"Payroll History"})]})]})]}),(0,a.jsx)(c.default,{href:"/admin/reports/querybuilder",className:"flex items-center px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ".concat(j?"bg-slate-100 text-slate-900 font-semibold":"text-slate-600 hover:bg-slate-50 hover:text-slate-900"),children:(0,a.jsx)("span",{children:"Query Builder"})}),(0,a.jsxs)(c.default,{href:"/admin/reports/analytics",className:"flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ".concat(N?"bg-slate-100 text-slate-900 font-semibold":"text-slate-600 hover:bg-slate-50 hover:text-slate-900"),children:[(0,a.jsx)("span",{children:"Advanced Analytics Hub"}),(0,a.jsx)("span",{className:"text-[10px] font-bold text-amber-500 uppercase tracking-wider",children:"BETA"})]})]})}),(0,a.jsxs)("div",{className:"flex h-11 items-center justify-between px-4 sm:px-6 bg-white border-b border-[#E2E8F0]",children:[(0,a.jsxs)("div",{className:"flex items-center gap-1.5 text-xs text-slate-500 font-normal",children:[(0,a.jsx)(c.default,{href:"/admin",className:"hover:text-slate-800 transition-colors",children:"Home"}),(0,a.jsx)("span",{children:">"}),(0,a.jsx)("span",{className:"font-medium text-slate-700",children:t})]}),(0,a.jsxs)("div",{className:"flex items-center gap-2.5 sm:gap-3",children:[(0,a.jsxs)("div",{className:"flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs shadow-2xs hover:border-slate-400 transition-colors",children:[(0,a.jsx)(i.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,a.jsx)("span",{className:"text-slate-500 font-normal",children:"Payroll Month:"}),(0,a.jsxs)("select",{value:f,onChange:e=>v(e.target.value),"aria-label":"Payroll Month",className:"bg-transparent font-medium text-slate-800 outline-none cursor-pointer",children:[(0,a.jsx)("option",{value:"Nov'26",children:"Nov'26"}),(0,a.jsx)("option",{value:"Oct'26",children:"Oct'26"}),(0,a.jsx)("option",{value:"Sep'26",children:"Sep'26"})]}),(0,a.jsx)(r.Z,{className:"h-3 w-3 text-slate-400 pointer-events-none"})]}),(0,a.jsxs)("div",{className:"flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs shadow-2xs hover:border-slate-400 transition-colors",children:[(0,a.jsx)(o.Z,{className:"h-3.5 w-3.5 text-slate-400"}),(0,a.jsxs)("select",{value:b,onChange:e=>g(e.target.value),"aria-label":"Employee Filter",className:"bg-transparent font-medium text-slate-800 outline-none cursor-pointer",children:[(0,a.jsx)("option",{value:"All",children:"All"}),(0,a.jsx)("option",{value:"Engineering",children:"Engineering"}),(0,a.jsx)("option",{value:"HR",children:"Human Resources"}),(0,a.jsx)("option",{value:"Sales",children:"Sales"})]}),(0,a.jsx)(r.Z,{className:"h-3 w-3 text-slate-400 pointer-events-none"})]}),(0,a.jsx)("button",{type:"button",title:"Recent Activity","aria-label":"Recent Activity",className:"flex h-7 w-7 items-center justify-center rounded border border-[#CBD5E0] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition active:scale-95 shadow-2xs",children:(0,a.jsx)(n.Z,{className:"h-3.5 w-3.5 text-slate-600"})})]})]})]})}},66398:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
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
 */let a=(0,s(59565).Z)("ChevronUp",[["path",{d:"m18 15-6-6-6 6",key:"153udz"}]])},13173:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("CircleCheck",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]])},1804:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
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
 */let a=(0,s(59565).Z)("HeartHandshake",[["path",{d:"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",key:"c3ymky"}],["path",{d:"M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66",key:"4oyue0"}],["path",{d:"m18 15-2-2",key:"60u0ii"}],["path",{d:"m15 18-2-2",key:"6p76be"}]])},43011:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("History",[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}],["path",{d:"M12 7v5l4 2",key:"1fdv2h"}]])},48333:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("House",[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"1d0kgt"}]])},74969:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
 * @license lucide-react v0.438.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let a=(0,s(59565).Z)("Inbox",[["polyline",{points:"22 12 16 12 14 15 10 15 8 12 2 12",key:"o97t9d"}],["path",{d:"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",key:"oot6mr"}]])},55792:function(e,t,s){"use strict";s.d(t,{Z:function(){return a}});/**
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
 */let a=(0,s(59565).Z)("Users",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["path",{d:"M16 3.13a4 4 0 0 1 0 7.75",key:"1da9ce"}]])},87659:function(e,t,s){"use strict";s.d(t,{default:function(){return r.a}});var a=s(65469),r=s.n(a)}},function(e){e.O(0,[6095,3031,5469,8958,7762,1293,3045,1744],function(){return e(e.s=36526)}),_N_E=e.O()}]);