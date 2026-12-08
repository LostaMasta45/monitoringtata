import type { Filters, Project } from "@/lib/domain";
import { alarmLabel,formatDate,rupiah,sortLabels,stageLabels,todayWib } from "./domain";
import { reportCells, reportColumns, reportSummary, reportText } from "./report-data";

export const headings=["No. PO","Lokasi / Plant","Deskripsi Pekerjaan","Nilai PO (Rp)","PIC","Tanggal Terbit PO","Deadline Proyek (Target BAP)","Status Alarm","Status Proyek","Progress Lapangan (%)","Tanggal BAP Aktual","Tanggal Invoicing","Tanggal Terbayar","Catatan"];
export function protectCell(value:string){
  return /^[\s\uFEFF]*[=+\-@]/u.test(value)||/^[\s\uFEFF]*[\t\r]/u.test(value) ? "'"+value:value;
}
function encodeCell(value:string) {
  return '"'+value.replaceAll('"','""')+'"';
}
function rows(project:Project,pdf:boolean,today:string,plantNames:Map<string,string>) {
  const date=(value:string|null)=>pdf?formatDate(value):value??"";
  const safe=(text:string|null)=>pdf?text??"":protectCell(text??"");
  return [safe(project.po_number),safe(plantNames.get(project.plant_id)??project.plant_name),safe(project.description),
    pdf?rupiah(project.po_value):project.po_value,safe(project.pic),date(project.po_date),date(project.deadline_date),alarmLabel(project,today),
    stageLabels[project.status],String(project.progress),date(project.bap_date),date(project.invoice_date),date(project.paid_date),safe(project.notes)];
}
export function exportMeta(f:Filters,plant:string) {
  const scope=[f.year?String(f.year):"Semua tahun",plant,f.status?stageLabels[f.status]:"Semua status",f.archived?"Arsip":"Aktif"];
  if(f.alarm)scope.push(f.alarm==="active"?"Alarm aktif":f.alarm==="CRITICAL"?"Kritis":"Peringatan");
  if(f.q)scope.push("Cari "+f.q);
  scope.push(sortLabels[f.sort]);
  return scope.join(" · ");
}
export function createCsv(projects:Project[],subtotal:string,summary:string,plantNames:Map<string,string>) {
  const today=todayWib();
  const columns=(first:string,second:string)=>[first,second,...Array<string>(12).fill("")];
  const lines=[headings,...projects.map((p)=>rows(p,false,today,plantNames)),columns("Total PO",String(projects.length)),
    ["Subtotal","","",subtotal,...Array<string>(10).fill("")],columns("AJM · Daftar PO",today),columns("Filter",protectCell(summary))];
  return "\uFEFF"+lines.map((line)=>line.map(encodeCell).join(",")).join("\r\n")+"\r\n";
}
export async function createPdf(projects:Project[],subtotal:string,summary:string,plantNames:Map<string,string>) {
  const [{jsPDF},{autoTable}]=await Promise.all([import("jspdf"),import("jspdf-autotable")]);
  const doc=new jsPDF({orientation:"landscape",unit:"mm",format:"a4",compress:true,putOnlyUsedFonts:true});
  doc.setProperties({title:"AJM - Laporan Monitoring PO",subject:reportText(summary),creator:"AJM Monitoring"});
  const date=todayWib();
  doc.setFont("helvetica","normal").setFontSize(8);
  const header=doc.splitTextToSize(reportText(summary),273) as string[];
  const metaHeight=header.length*3.8;
  const summaryY=29+metaHeight;
  const tableY=summaryY+26;
  const metrics=reportSummary(projects,subtotal);
  autoTable(doc,{
    head:[reportColumns], body:projects.map((p)=>reportCells(p,date,plantNames).map(reportText)),
    foot:[[{content:"Total - "+projects.length+" PO",colSpan:2},rupiah(subtotal),{content:"Sesuai cakupan filter yang dipilih",colSpan:3}]],
    showHead:"everyPage",showFoot:"lastPage",
    startY:tableY,margin:{top:30+metaHeight,left:12,right:12,bottom:16},tableWidth:273,rowPageBreak:"avoid",
    theme:"plain",
    styles:{font:"helvetica",fontSize:8,overflow:"linebreak",cellPadding:3,valign:"top",textColor:[30,41,59],lineWidth:0.12,lineColor:[226,232,240]},
    headStyles:{fillColor:[23,38,61],textColor:255,fontSize:8,fontStyle:"bold",cellPadding:3.3},
    alternateRowStyles:{fillColor:[248,250,252]},footStyles:{fillColor:[237,242,248],textColor:[23,38,61],fontStyle:"bold"},
    columnStyles:{0:{cellWidth:42,fontStyle:"bold"},1:{cellWidth:79},2:{cellWidth:34,halign:"right"},3:{cellWidth:49,fontSize:7.5},4:{cellWidth:39},5:{cellWidth:30,fontSize:7.5}},
    willDrawPage:(hook)=>{
      doc.setFillColor(23,38,61).roundedRect(12,9,14,9,2,2,"F");
      doc.setFont("helvetica","bold").setFontSize(10).setTextColor(255).text("AJM",19,15,{align:"center"});
      doc.setFontSize(15).setTextColor(23,38,61).text("Laporan Monitoring PO",30,15);
      doc.setFont("helvetica","normal").setFontSize(8).setTextColor(83,97,118).text("Diekspor "+formatDate(date)+" | WIB",285,14,{align:"right"});
      header.forEach((line,i)=>doc.text(line,12,24+i*3.8));
      if(hook.pageNumber===1){
        metrics.forEach((metric,i)=>{
          const x=12+i*69.25;
          doc.setFillColor(245,247,250).setDrawColor(226,232,240).roundedRect(x,summaryY,65.25,21,2,2,"FD");
          doc.setFont("helvetica","normal").setFontSize(7).setTextColor(83,97,118).text(metric.label,x+3,summaryY+5);
          doc.setFont("helvetica","bold").setFontSize(10).setTextColor(metric.color).text(metric.value,x+3,summaryY+11.5);
          doc.setFont("helvetica","normal").setFontSize(7).setTextColor(83,97,118).text(metric.detail,x+3,summaryY+17);
        });
      }
    },
  });
  for(let page=1;page<=doc.getNumberOfPages();page++){
    doc.setPage(page);doc.setDrawColor(226,232,240).line(12,198,285,198);
    doc.setFont("helvetica","normal").setFontSize(7).setTextColor(83,97,118);
    doc.text("AJM Monitoring | Nilai penuh PO berdasarkan status tahap",12,203);
    doc.text("Halaman "+page+" / "+doc.getNumberOfPages(),285,203,{align:"right"});
  }
  return doc.output("arraybuffer");
}
