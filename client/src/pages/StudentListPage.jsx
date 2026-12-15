// import React, { useState, useEffect, useMemo } from "react";
// import { Link } from "react-router-dom";
// import studentService from "../services/studentService";
// import authService from "../services/authService";
// import userService from "../services/userService";
// import * as Dialog from "@radix-ui/react-dialog";
// import ReportCardPage from "./ReportCardPage";
// import { socket } from "../components/socket";
// import toast from "react-hot-toast";
// import ReactQuill from "react-quill-new";
// import "react-quill-new/dist/quill.snow.css";

// const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

// const StudentListPage = () => {
//   const [currentUser] = useState(authService.getCurrentUser());
//   const [allStudents, setAllStudents] = useState([]);
//   const [selectedGrade, setSelectedGrade] = useState(
//     () => localStorage.getItem("selectedGrade") || "",
//   );
//   const [availableGrades, setAvailableGrades] = useState(() => {
//     try {
//       return JSON.parse(localStorage.getItem("availableGrades") || "[]");
//     } catch {
//       return [];
//     }
//   });
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [searchQuery, setSearchQuery] = useState("");
//   const [reportStudentId, setReportStudentId] = useState(null);

//   const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
//   const [newGrade, setNewGrade] = useState("");
//   const [newSection, setNewSection] = useState("");
//   const [availableSections, setAvailableSections] = useState([]);

//   const [sendStatuses, setSendStatuses] = useState({});
//   const [customMessage, setCustomMessage] = useState("");
//   const [whatsappReady, setWhatsappReady] = useState(false);
//   const [personalMessageStudentId, setPersonalMessageStudentId] =
//     useState(null);
//   const [personalMessageContent, setPersonalMessageContent] = useState("");
//   const [selectedStudentIds, setSelectedStudentIds] = useState([]);
//   const [isBulkUploading, setIsBulkUploading] = useState(false);
//   const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0 });
//   const [hiddenStudentForReport, setHiddenStudentForReport] = useState(null);
//   const [bulkActionType, setBulkActionType] = useState("");

//   const formatDate = (dateString) => {
//     if (!dateString) return "No Data";
//     const options = { day: "2-digit", month: "short", year: "numeric" };
//     return new Date(dateString).toLocaleDateString("en-IN", options);
//   };

//   const sortGrades = (grades = []) => {
//     return [...grades].sort((a, b) =>
//       String(a).localeCompare(String(b), undefined, {
//         numeric: true,
//         sensitivity: "base",
//       }),
//     );
//   };

//   useEffect(() => {
//     if (selectedGrade) localStorage.setItem("selectedGrade", selectedGrade);
//     else localStorage.removeItem("selectedGrade");
//   }, [selectedGrade]);

//   useEffect(() => {
//     localStorage.setItem("availableGrades", JSON.stringify(availableGrades));
//   }, [availableGrades]);

//   useEffect(() => {
//     const fetchStatus = async () => {
//       try {
//         const res = await fetch(`${API_URL}/whatsapp/status`);
//         const data = await res.json();
//         setWhatsappReady(data.status === "connected");
//       } catch (e) {
//         setWhatsappReady(false);
//       }
//     };

//     fetchStatus();

//     socket.on("ready", () => setWhatsappReady(true));
//     socket.on("disconnected", () => setWhatsappReady(false));
//     socket.on("qr", () => setWhatsappReady(false));

//     return () => {
//       socket.off("ready");
//       socket.off("disconnected");
//       socket.off("qr");
//     };
//   }, []);

//   const quillModules = {
//     toolbar: [
//       [{ header: [1, 2, false] }],
//       ["bold", "italic", "underline"],
//       [{ list: "ordered" }, { list: "bullet" }],
//       ["blockquote"],
//       ["clean"],
//     ],
//   };

//   const quillFormats = [
//     "header",
//     "bold",
//     "italic",
//     "underline",
//     "list",
//     "blockquote",
//   ];

//   const htmlToWhatsappText = (html = "") => {
//     const temp = document.createElement("div");
//     temp.innerHTML = html;

//     temp.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));

//     temp.querySelectorAll("p").forEach((p) => {
//       p.insertAdjacentText("beforeend", "\n\n");
//     });

//     temp.querySelectorAll("li").forEach((li) => {
//       li.insertAdjacentText("afterbegin", "• ");
//       li.insertAdjacentText("beforeend", "\n");
//     });

//     const text = temp.textContent || temp.innerText || "";
//     return text.replace(/\n{3,}/g, "\n\n").trim();
//   };

//   const isQuillEmpty = (html = "") => {
//     return !htmlToWhatsappText(html).trim();
//   };

//   const loadInitialData = async () => {
//     try {
//       setLoading(true);
//       setError(null);

//       const studentRes = await studentService.getAllStudents();
//       const allFetchedStudents = studentRes.data.data || [];
//       setAllStudents(allFetchedStudents);

//       if (currentUser.role === "admin") {
//         setAvailableGrades((prev) => {
//           const fetchedGrades = allFetchedStudents
//             .map((s) => s.gradeLevel)
//             .filter(Boolean);

//           const mergedGrades = [
//             ...new Set(
//               [...prev, ...fetchedGrades, selectedGrade, newGrade].filter(
//                 Boolean,
//               ),
//             ),
//           ];

//           return sortGrades(mergedGrades);
//         });
//       } else {
//         const profileRes = await userService.getProfile();
//         const teacherGrades = [
//           ...new Set(
//             profileRes.data.subjectsTaught
//               ?.map((a) => a.subject?.gradeLevel)
//               .filter(Boolean) || [],
//           ),
//         ];
//         setAvailableGrades(sortGrades(teacherGrades));
//       }

//       const extractedSections = [
//         ...new Set(allFetchedStudents.map((s) => s.section)),
//       ]
//         .filter(Boolean)
//         .sort();

//       if (extractedSections.length === 0) extractedSections.push("A", "B", "C");
//       setAvailableSections(extractedSections);

//       const initialStatuses = {};
//       allFetchedStudents.forEach((s) => {
//         initialStatuses[s.id || s._id] = "Idle";
//       });
//       setSendStatuses(initialStatuses);
//     } catch (err) {
//       setError("Failed to load initial student data.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     loadInitialData();
//   }, [currentUser.role]);

//   const filteredStudents = useMemo(() => {
//     if (!selectedGrade) return [];
//     return allStudents
//       .filter((student) => student.gradeLevel === selectedGrade)
//       .filter((student) => {
//         if (!searchQuery.trim()) return true;
//         const q = searchQuery.trim().toLowerCase();
//         return (
//           student.fullName.toLowerCase().includes(q) ||
//           (student.studentId &&
//             student.studentId.toString().toLowerCase().includes(q))
//         );
//       })
//       .sort((a, b) => a.fullName.localeCompare(b.fullName));
//   }, [selectedGrade, allStudents, searchQuery]);

//   const handleCheckboxChange = (id, checked) => {
//     setSelectedStudentIds((prev) =>
//       checked ? [...prev, id] : prev.filter((x) => x !== id),
//     );
//   };

//   const handleSelectAll = (checked) => {
//     setSelectedStudentIds(checked ? filteredStudents.map((s) => s._id) : []);
//   };

//   const updateStatus = (id, status) => {
//     setSendStatuses((prev) => ({ ...prev, [id]: status }));
//   };

//   const handleBulkGenerateReports = async () => {
//     const validStudents = filteredStudents.filter((s) =>
//       selectedStudentIds.includes(s._id),
//     );
//     if (validStudents.length === 0)
//       return toast.error("Please select at least one student!");
//     if (
//       !window.confirm(
//         `Auto-Upload Report Cards for ${validStudents.length} students?`,
//       )
//     )
//       return;

//     const originalMeta = document.querySelector("meta[name=viewport]");
//     const newMeta = document.createElement("meta");
//     newMeta.name = "viewport";
//     newMeta.content = "width=1200";
//     document.head.appendChild(newMeta);
//     if (originalMeta) originalMeta.remove();

//     setBulkActionType("upload");
//     setIsBulkUploading(true);
//     setBulkProgress({ current: 0, total: validStudents.length });

//     for (let i = 0; i < validStudents.length; i++) {
//       const student = validStudents[i];
//       setBulkProgress({ current: i + 1, total: validStudents.length });
//       updateStatus(student._id, "Generating ⏳");

//       setHiddenStudentForReport(student._id);

//       let waitTime = 0;
//       let btn = null;
//       while (waitTime < 12000) {
//         await new Promise((r) => setTimeout(r, 500));
//         btn = document.getElementById(`trigger-upload-${student._id}`);
//         if (btn) break;
//         waitTime += 500;
//       }

//       if (btn) {
//         updateStatus(student._id, "Uploading ☁️");
//         await new Promise((r) => setTimeout(r, 1000));
//         btn.click();
//         await new Promise((r) => setTimeout(r, 6000));
//         updateStatus(student._id, "Uploaded ✓");
//       } else {
//         updateStatus(student._id, "Failed ✗ (Timeout)");
//       }

//       setHiddenStudentForReport(null);
//       await new Promise((r) => setTimeout(r, 500));
//     }

//     document.head.removeChild(newMeta);
//     if (originalMeta) document.head.appendChild(originalMeta);

//     toast.success("Bulk Upload Completed!");
//     setIsBulkUploading(false);
//     loadInitialData();
//   };

//   const submitBulkClassUpdate = async () => {
//     if (!newGrade.trim()) return toast.error("Please select the new class!");

//     const validStudents = filteredStudents.filter((s) =>
//       selectedStudentIds.includes(s.id || s._id),
//     );
//     if (validStudents.length === 0)
//       return toast.error("No valid students selected.");

//     if (
//       !window.confirm(
//         `Are you sure you want to move ${validStudents.length} students to ${newGrade}-${newSection || "A"}?`,
//       )
//     )
//       return;

//     try {
//       setLoading(true);

//       const token = JSON.parse(localStorage.getItem("user"))?.token;
//       if (!token)
//         throw new Error("No authentication token found. Please login again.");

//       const promotedGrade = newGrade.trim();

//       const res = await fetch(`${API_URL}/students/bulk-update-class`, {
//         method: "PUT",
//         headers: {
//           "Content-Type": "application/json",
//           Authorization: `Bearer ${token}`,
//         },
//         body: JSON.stringify({
//           studentIds: validStudents.map((s) => s.id || s._id),
//           newGradeLevel: promotedGrade,
//           newSection: newSection.trim() || "A",
//         }),
//       });

//       const textResponse = await res.text();
//       let data;
//       try {
//         data = JSON.parse(textResponse);
//       } catch (e) {
//         throw new Error("Server returned an invalid response.");
//       }

//       if (res.ok && data.success !== false) {
//         setAvailableGrades((prev) =>
//           sortGrades([
//             ...new Set([...prev, selectedGrade, promotedGrade].filter(Boolean)),
//           ]),
//         );

//         toast.success(data.message || "Classes updated successfully!");
//         setIsUpdateModalOpen(false);
//         setSelectedStudentIds([]);
//         setSelectedGrade(promotedGrade);
//         setNewGrade("");
//         setNewSection("");
//         await loadInitialData();
//       } else {
//         toast.error(data.message || "Failed to update classes");
//       }
//     } catch (err) {
//       console.error("Bulk Update Error:", err);
//       toast.error(err.message || "Network error. Could not update.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleBulkPrint = async () => {
//     const validStudents = filteredStudents.filter((s) =>
//       selectedStudentIds.includes(s._id),
//     );
//     if (validStudents.length === 0)
//       return toast.error("Please select students to print!");
//     if (
//       !window.confirm(
//         `Generate Print Preview for ${validStudents.length} students?`,
//       )
//     )
//       return;

//     const originalMeta = document.querySelector("meta[name=viewport]");
//     const newMeta = document.createElement("meta");
//     newMeta.name = "viewport";
//     newMeta.content = "width=1200";
//     document.head.appendChild(newMeta);
//     if (originalMeta) originalMeta.remove();

//     setBulkActionType("print");
//     setIsBulkUploading(true);
//     setBulkProgress({ current: 0, total: validStudents.length });

//     let combinedHTML = "";

//     for (let i = 0; i < validStudents.length; i++) {
//       const student = validStudents[i];
//       setBulkProgress({ current: i + 1, total: validStudents.length });
//       updateStatus(student._id, "Preparing Print ⏳");

//       setHiddenStudentForReport(student._id);

//       let waitTime = 0;
//       let printArea = null;
//       while (waitTime < 10000) {
//         await new Promise((r) => setTimeout(r, 500));
//         printArea = document.getElementById(`printableArea-${student._id}`);
//         if (printArea) break;
//         waitTime += 500;
//       }

//       if (printArea) {
//         await new Promise((r) => setTimeout(r, 1000));
//         combinedHTML += `
//   <div class="print-page-wrapper" style="page-break-after: always;">
//     ${printArea.innerHTML}
//   </div>
// `;
//         updateStatus(student._id, "Print Ready ✓");
//       } else {
//         updateStatus(student._id, "Failed ✗");
//       }

//       setHiddenStudentForReport(null);
//       await new Promise((r) => setTimeout(r, 300));
//     }

//     document.head.removeChild(newMeta);
//     if (originalMeta) document.head.appendChild(originalMeta);

//     setIsBulkUploading(false);

//     if (combinedHTML) {
//       let styles = "";
//       for (const sheet of document.styleSheets) {
//         try {
//           styles += Array.from(sheet.cssRules)
//             .map((rule) => rule.cssText)
//             .join("\n");
//         } catch (e) {}
//       }

//       const printWindow = window.open("", "", "height=800,width=1200");
//       if (printWindow) {
//         printWindow.document.write(`
//           <html>
//             <head>
//               <title>Bulk Print Reports</title>
//               <meta name="viewport" content="width=900">
//               <style>${styles}</style>
//               <style>
//                 html, body {
//                   margin: 0 !important;
//                   padding: 0 !important;
//                   background: #ffffff !important;
//                   -webkit-print-color-adjust: exact !important;
//                   print-color-adjust: exact !important;
//                   width: 100% !important;
//                 }

//                 .print-page-wrapper {
//                   width: 900px !important;
//                   max-width: 900px !important;
//                   min-width: 900px !important;
//                   margin: 0 auto !important;
//                   padding: 0 !important;
//                   display: block !important;
//                 }

//                 @page {
//                   size: A4 portrait;
//                   margin: 10mm auto !important;
//                 }

//                 @media print {
//                   html, body {
//                     width: 100% !important;
//                     display: flex !important;
//                     flex-direction: column !important;
//                     align-items: center !important;
//                   }

//                   .print-page-wrapper {
//                     width: 100% !important;
//                     max-width: 190mm !important;
//                     margin: 0 auto !important;
//                     page-break-after: always !important;
//                   }

//                   .no-print {
//                     display: none !important;
//                   }
//                 }
//               </style>
//             </head>
//             <body>
//               ${combinedHTML}
//             </body>
//           </html>
//         `);
//         printWindow.document.close();
//         setTimeout(() => {
//           printWindow.focus();
//           printWindow.print();
//         }, 2000);
//       } else {
//         alert("Popup blocked! Please allow popups in your browser.");
//       }
//     }
//   };

//   const processBroadcast = async (reportType, labelName, payloadFn) => {
//     const validStudents = filteredStudents.filter((s) =>
//       selectedStudentIds.includes(s._id),
//     );
//     if (validStudents.length === 0) return toast.error("No students selected.");
//     if (
//       !window.confirm(`Send ${labelName} to ${validStudents.length} parents?`)
//     )
//       return;

//     for (const student of validStudents) {
//       try {
//         updateStatus(student._id, `${labelName}: Sending...`);
//         const payload = payloadFn(student);
//         const route =
//           reportType === "custom"
//             ? "/whatsapp/send-custom-message"
//             : "/whatsapp/send-report-links";

//         const res = await fetch(`${API_URL}${route}`, {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify(payload),
//         });

//         updateStatus(
//           student._id,
//           res.ok ? `${labelName}: Sent ✓` : `${labelName}: Failed ✗`,
//         );
//       } catch {
//         updateStatus(student._id, `${labelName}: Failed ✗`);
//       }
//     }

//     toast.success(`${labelName} Processed!`);
//   };

//   const sendReportCardsToParents = () => {
//     processBroadcast("reportCard", "Report Card", (student) => {
//       const msg = `Dear ${student.parentContact?.parentName || "Parent"},\n\nGreetings from Aneja Kiddos School.\n\nWe are pleased to share the academic report card for your ward, *${student.fullName}*.\n\n*Student Details:*\n• Class: ${student.gradeLevel || "N/A"}\n• Section: ${student.section || "N/A"}\n\nPlease find the detailed report card attached with this message. We encourage you to review the academic progress and reach out to the class teacher for any queries.\n\nWarm regards,\n*Administration*\n*Aneja Kiddos School*`;

//       return {
//         students: [
//           {
//             id: student._id,
//             fullName: student.fullName,
//             parentContact: student.parentContact,
//             parentPhone: student.parentContact?.phone,
//             reportLink: student.reportCardUrl,
//             reportType: "reportCard",
//             message: msg,
//           },
//         ],
//       };
//     });
//   };

//   const sendClassTestReportsToParents = () => {
//     processBroadcast("classTest", "Class Test", (student) => {
//       const msg = `Dear ${student.parentContact?.parentName || "Parent"},\n\nGreetings from Aneja Kiddos School.\n\nPlease find attached the recent *Class Test Report* for your ward.\n\n*Student Details:*\n• Name: *${student.fullName}*\n• Class: ${student.gradeLevel || "N/A"}\n• Section: ${student.section || "N/A"}\n\nWe encourage you to review the scores to track their continuous academic progress. If you have any concerns, please feel free to connect with the respective subject teachers.\n\nWarm regards,\n*Administration*\n*Aneja Kiddos School*`;

//       return {
//         students: [
//           {
//             id: student._id,
//             parentPhone: student.parentContact?.phone,
//             reportLink: student.reportClassTestUrl,
//             reportType: "classTest",
//             message: msg,
//           },
//         ],
//       };
//     });
//   };

//   const sendNtseReportsToParents = () => {
//     processBroadcast("ntse", "NTSE", (student) => {
//       const msg = `Dear ${student.parentContact?.parentName || "Parent"},\n\nGreetings from Aneja Kiddos School.\n\nWe are sharing the attached *NTSE (National Talent Search Examination) Report* for your ward.\n\n*Student Details:*\n• Name: *${student.fullName}*\n• Class: ${student.gradeLevel || "N/A"}\n• Section: ${student.section || "N/A"}\n\nThis assessment helps us gauge their aptitude for competitive environments. Kindly go through the detailed report attached herewith.\n\nWarm regards,\n*Administration*\n*Aneja Kiddos School*`;

//       return {
//         students: [
//           {
//             id: student._id,
//             parentPhone: student.parentContact?.phone,
//             reportLink: student.reportNTSEUrl,
//             reportType: "ntse",
//             message: msg,
//           },
//         ],
//       };
//     });
//   };

//   const sendPtReportsToParents = () => {
//     processBroadcast("ptTest", "PT Test", (student) => {
//       const msg = `Dear ${student.parentContact?.parentName || "Parent"},\n\nGreetings from Aneja Kiddos School.\n\nPlease find attached the *Periodic Test (PT) Report* for your ward.\n\n*Student Details:*\n• Name: *${student.fullName}*\n• Class: ${student.gradeLevel || "N/A"}\n• Section: ${student.section || "N/A"}\n\nPeriodic assessments are crucial for identifying areas of improvement and strengths. We request you to review the attached document and guide them accordingly at home.\n\nWarm regards,\n*Administration*\n*Aneja Kiddos School*`;

//       return {
//         students: [
//           {
//             id: student._id,
//             parentPhone: student.parentContact?.phone,
//             reportLink: student.reportPTUrl,
//             reportType: "ptTest",
//             message: msg,
//           },
//         ],
//       };
//     });
//   };

//   const sendCustomBulk = () => {
//     const formattedMessage = htmlToWhatsappText(customMessage);

//     if (!formattedMessage.trim()) {
//       return toast.error("Please enter a custom message!");
//     }

//     processBroadcast("custom", "Custom Msg", (student) => ({
//       students: [
//         {
//           id: student._id,
//           parentPhone: student.parentContact?.phone,
//           message: formattedMessage,
//         },
//       ],
//     }));
//   };

//   const sendPersonalMsg = async (student) => {
//     const formattedMessage = htmlToWhatsappText(personalMessageContent);

//     if (!formattedMessage.trim()) return;

//     try {
//       updateStatus(student._id, "Personal: Sending...");

//       const payload = {
//         students: [
//           {
//             id: student._id,
//             parentPhone: student.parentContact?.phone,
//             message: formattedMessage,
//           },
//         ],
//       };

//       const res = await fetch(`${API_URL}/whatsapp/send-personal-message`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(payload),
//       });

//       updateStatus(
//         student._id,
//         res.ok ? "Personal: Sent ✓" : "Personal: Failed ✗",
//       );

//       if (res.ok) {
//         setPersonalMessageStudentId(null);
//         setPersonalMessageContent("");
//         toast.success("Sent");
//       }
//     } catch {
//       updateStatus(student._id, "Personal: Failed ✗");
//     }
//   };

//   if (loading)
//     return (
//       <div className="flex justify-center mt-20">
//         <div className="w-10 h-10 border-4 border-violet-100 border-t-violet-600 rounded-full animate-spin"></div>
//       </div>
//     );

//   return (
//     <div className="min-h-screen bg-gray-50 pb-20 p-3 md:p-8 animate-fade-in">
//       {hiddenStudentForReport && (
//         <div
//           style={{
//             position: "fixed",
//             top: 0,
//             left: "-99999px",
//             zIndex: -999,
//             width: "900px",
//             minWidth: "900px",
//             maxWidth: "900px",
//             backgroundColor: "white",
//             overflow: "hidden",
//           }}
//         >
//           <ReportCardPage
//             studentId={hiddenStudentForReport}
//             isAutoUploadMode={true}
//           />
//         </div>
//       )}

//       {isBulkUploading && (
//         <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex flex-col items-center justify-center text-white">
//           <div className="bg-white p-8 rounded-2xl text-center shadow-2xl max-w-sm w-full">
//             <div className="w-16 h-16 border-4 border-violet-100 border-t-violet-600 rounded-full animate-spin mx-auto mb-4"></div>
//             <h3 className="text-gray-900 font-extrabold text-xl mb-1">
//               {bulkActionType === "upload"
//                 ? "Uploading Reports..."
//                 : "Preparing Print..."}
//             </h3>
//             <p className="text-gray-500 font-medium text-sm mb-4">
//               Please do not close this window.
//             </p>

//             <div className="bg-gray-100 rounded-full h-3 w-full overflow-hidden mb-2">
//               <div
//                 className="bg-violet-600 h-full transition-all duration-300"
//                 style={{
//                   width: `${(bulkProgress.current / bulkProgress.total) * 100}%`,
//                 }}
//               ></div>
//             </div>
//             <p className="text-violet-600 font-extrabold text-md">
//               {bulkProgress.current} / {bulkProgress.total} Processed
//             </p>
//           </div>
//         </div>
//       )}

//       <div className="max-w-[1300px] mx-auto space-y-4 md:space-y-6">
//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100 gap-4">
//           <div className="flex items-center justify-between w-full sm:w-auto gap-3">
//             <h1 className="text-xl md:text-2xl font-extrabold text-gray-800">
//               Student Directory
//             </h1>
//             <div
//               className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
//                 whatsappReady
//                   ? "bg-green-100 text-green-700"
//                   : "bg-red-100 text-red-700"
//               }`}
//             >
//               {whatsappReady ? "● WA Online" : "● WA Offline"}
//             </div>
//           </div>

//           <div className="flex flex-row w-full sm:w-auto gap-2">
//             {currentUser.role === "admin" && (
//               <>
//                 <Link
//                   to="/students/add"
//                   className="flex-1 sm:flex-none text-center bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold py-2 md:py-1.5 px-4 rounded-lg transition-all"
//                 >
//                   + Add
//                 </Link>
//                 <Link
//                   to="/students/import"
//                   className="flex-1 sm:flex-none text-center bg-gray-800 hover:bg-gray-900 text-white text-sm font-bold py-2 md:py-1.5 px-4 rounded-lg transition-all"
//                 >
//                   📊 Import
//                 </Link>
//               </>
//             )}
//           </div>
//         </div>

//         <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center justify-between">
//           <div className="flex items-center gap-3 w-full md:w-auto">
//             <span className="text-sm font-bold text-gray-500 uppercase whitespace-nowrap">
//               Class:
//             </span>
//             <select
//               value={selectedGrade}
//               onChange={(e) => {
//                 setSelectedGrade(e.target.value);
//                 setSelectedStudentIds([]);
//               }}
//               className="w-full md:w-40 border border-gray-300 rounded-lg p-2.5 md:p-2 text-sm font-semibold focus:ring-2 focus:ring-violet-500 outline-none cursor-pointer bg-gray-50"
//             >
//               <option value="">-- Select --</option>
//               {availableGrades.map((g) => (
//                 <option key={g} value={g}>
//                   {g}
//                 </option>
//               ))}
//             </select>
//           </div>

//           {selectedGrade && (
//             <div className="relative w-full md:w-72">
//               <input
//                 type="text"
//                 placeholder="Search Name or ID..."
//                 value={searchQuery}
//                 onChange={(e) => setSearchQuery(e.target.value)}
//                 className="w-full border border-gray-300 rounded-lg py-2.5 md:py-2 px-3 text-sm focus:ring-2 focus:ring-violet-500 outline-none bg-gray-50"
//               />
//             </div>
//           )}
//         </div>

//         {selectedGrade && selectedStudentIds.length > 0 && (
//           <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fade-in">
//             <div className="flex items-center justify-between w-full sm:w-auto">
//               <span className="text-indigo-800 font-bold text-xs bg-white px-3 py-1.5 rounded-full shadow-sm whitespace-nowrap border border-indigo-100">
//                 {selectedStudentIds.length} Selected
//               </span>

//               <label className="sm:hidden flex items-center gap-2 text-xs font-bold text-indigo-700">
//                 <input
//                   type="checkbox"
//                   className="rounded text-violet-600 focus:ring-violet-500"
//                   onChange={(e) => handleSelectAll(e.target.checked)}
//                   checked={
//                     filteredStudents.length > 0 &&
//                     filteredStudents.every((s) =>
//                       selectedStudentIds.includes(s._id),
//                     )
//                   }
//                 />
//                 Select All
//               </label>
//             </div>

//             <div className="flex flex-row overflow-x-auto w-full pb-2 sm:pb-0 gap-2 hide-scrollbar">
//               <button
//                 onClick={handleBulkPrint}
//                 disabled={isBulkUploading}
//                 className="bg-white hover:bg-gray-100 text-gray-800 text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap shadow-sm border border-gray-200 flex items-center gap-1"
//               >
//                 🖨️ Bulk Print
//               </button>

//               <button
//                 onClick={handleBulkGenerateReports}
//                 disabled={isBulkUploading}
//                 className="bg-black hover:bg-gray-800 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap shadow-sm border border-gray-900 flex items-center gap-1"
//               >
//                 ⚡ Auto-Upload
//               </button>

//               {(currentUser.role === "admin" ||
//                 currentUser.role === "principal") && (
//                 <button
//                   onClick={() => setIsUpdateModalOpen(true)}
//                   disabled={isBulkUploading}
//                   className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap shadow-sm border border-orange-600 flex items-center gap-1"
//                 >
//                   🔄 Promote / Update Class
//                 </button>
//               )}

//               <div className="w-px bg-indigo-200 shrink-0 mx-1 hidden sm:block h-6"></div>

//               <div className="min-w-[320px] max-w-[520px] bg-white rounded-lg border border-indigo-200 overflow-hidden">
//                 <ReactQuill
//                   theme="snow"
//                   value={customMessage}
//                   onChange={setCustomMessage}
//                   modules={quillModules}
//                   formats={quillFormats}
//                   placeholder="Type custom message..."
//                 />
//               </div>

//               <button
//                 onClick={sendCustomBulk}
//                 disabled={!whatsappReady || isQuillEmpty(customMessage)}
//                 className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
//               >
//                 💬 Send
//               </button>

//               <div className="w-px bg-indigo-200 shrink-0 mx-1 hidden sm:block"></div>

//               <button
//                 onClick={sendReportCardsToParents}
//                 disabled={!whatsappReady}
//                 className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
//               >
//                 Report Card
//               </button>
//               <button
//                 onClick={sendClassTestReportsToParents}
//                 disabled={!whatsappReady}
//                 className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
//               >
//                 Class Test
//               </button>
//               <button
//                 onClick={sendNtseReportsToParents}
//                 disabled={!whatsappReady}
//                 className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
//               >
//                 NTSE
//               </button>
//               <button
//                 onClick={sendPtReportsToParents}
//                 disabled={!whatsappReady}
//                 className="bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
//               >
//                 PT
//               </button>
//             </div>
//           </div>
//         )}

//         {selectedGrade ? (
//           <>
//             <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
//               <table className="w-full text-left text-sm border-collapse">
//                 <thead>
//                   <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider text-[11px]">
//                     <th className="py-3 px-4 w-10 text-center">
//                       <input
//                         type="checkbox"
//                         onChange={(e) => handleSelectAll(e.target.checked)}
//                         checked={
//                           filteredStudents.length > 0 &&
//                           filteredStudents.every((s) =>
//                             selectedStudentIds.includes(s._id),
//                           )
//                         }
//                         className="cursor-pointer rounded text-violet-600 focus:ring-violet-500"
//                       />
//                     </th>
//                     <th className="py-3 px-4 font-bold text-gray-700">
//                       Student Detail
//                     </th>
//                     <th className="py-3 px-4 font-bold text-gray-700 text-center">
//                       Attached Documents
//                     </th>
//                     <th className="py-3 px-2 font-bold text-gray-700 text-center w-32">
//                       WA Status
//                     </th>
//                     <th className="py-3 px-4 font-bold text-gray-700 text-right">
//                       Quick Action
//                     </th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-gray-100">
//                   {filteredStudents.length > 0 ? (
//                     filteredStudents.map((student) => {
//                       const hasReportCard = !!student.reportCardUrl;
//                       const hasClassTest = !!student.reportClassTestUrl;
//                       const hasNtse = !!student.reportNTSEUrl;
//                       const hasPt = !!student.reportPTUrl;
//                       const hasAnyDoc =
//                         hasReportCard || hasClassTest || hasNtse || hasPt;
//                       const currentStatus = sendStatuses[student._id];

//                       return (
//                         <tr
//                           key={student._id}
//                           className="hover:bg-violet-50/50 transition-colors"
//                         >
//                           <td className="py-4 px-4 text-center">
//                             <input
//                               type="checkbox"
//                               checked={selectedStudentIds.includes(student._id)}
//                               onChange={(e) =>
//                                 handleCheckboxChange(
//                                   student._id,
//                                   e.target.checked,
//                                 )
//                               }
//                               className="cursor-pointer rounded text-violet-600 focus:ring-violet-500 w-4 h-4"
//                             />
//                           </td>

//                           <td className="py-4 px-4">
//                             <Link
//                               to={`/students/${student._id}`}
//                               className="font-bold text-gray-900 hover:text-violet-600 block text-[15px]"
//                             >
//                               {student.fullName}
//                             </Link>
//                             <div className="text-xs text-gray-500 font-mono mt-1 bg-gray-100 inline-block px-2 py-0.5 rounded">
//                               ID: {student.studentId} • Roll:{" "}
//                               {student.rollNumber || "-"}
//                             </div>
//                           </td>

//                           <td className="py-4 px-4 text-center">
//                             <div className="flex flex-col gap-1 items-center justify-center bg-gray-50 border border-gray-100 rounded-lg p-2 min-w-[140px]">
//                               {hasAnyDoc ? (
//                                 <>
//                                   <div className="flex flex-wrap justify-center gap-1 w-full">
//                                     {hasReportCard && (
//                                       <span
//                                         className="bg-violet-100 text-violet-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-violet-200"
//                                         title="Report Card"
//                                       >
//                                         RC
//                                       </span>
//                                     )}
//                                     {hasClassTest && (
//                                       <span
//                                         className="bg-blue-100 text-blue-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-blue-200"
//                                         title="Class Test"
//                                       >
//                                         CT
//                                       </span>
//                                     )}
//                                     {hasNtse && (
//                                       <span
//                                         className="bg-purple-100 text-purple-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-purple-200"
//                                         title="NTSE Report"
//                                       >
//                                         NTSE
//                                       </span>
//                                     )}
//                                     {hasPt && (
//                                       <span
//                                         className="bg-teal-100 text-teal-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-teal-200"
//                                         title="Periodic Test"
//                                       >
//                                         PT
//                                       </span>
//                                     )}
//                                   </div>
//                                   <span className="text-[10px] text-gray-500 flex items-center gap-1 font-medium mt-1">
//                                     🗓️ {formatDate(student.updatedAt)}
//                                   </span>
//                                 </>
//                               ) : (
//                                 <span className="text-gray-400 text-[11px] italic py-1">
//                                   No Docs Uploaded
//                                 </span>
//                               )}
//                             </div>
//                           </td>

//                           <td className="py-4 px-2 text-center">
//                             {currentStatus && currentStatus !== "Idle" && (
//                               <span
//                                 className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
//                                   currentStatus.includes("Sent")
//                                     ? "bg-green-50 text-green-700 border-green-200"
//                                     : currentStatus.includes("Failed")
//                                       ? "bg-red-50 text-red-700 border-red-200"
//                                       : "bg-yellow-50 text-yellow-700 border-yellow-200"
//                                 }`}
//                               >
//                                 {currentStatus}
//                               </span>
//                             )}
//                           </td>

//                           <td className="py-4 px-4 text-right">
//                             {personalMessageStudentId === student._id ? (
//                               <div className="flex items-center gap-1 justify-end">
//                                 <div className="w-[340px] bg-white border border-violet-300 rounded-lg overflow-hidden text-left">
//                                   <ReactQuill
//                                     theme="snow"
//                                     value={personalMessageContent}
//                                     onChange={setPersonalMessageContent}
//                                     modules={quillModules}
//                                     formats={quillFormats}
//                                     placeholder="Write personal message..."
//                                   />
//                                 </div>
//                                 <button
//                                   onClick={() => sendPersonalMsg(student)}
//                                   disabled={
//                                     isQuillEmpty(personalMessageContent) ||
//                                     !whatsappReady
//                                   }
//                                   className="bg-green-100 text-green-700 border border-green-200 rounded font-bold px-2 py-1 text-xs hover:bg-green-200"
//                                 >
//                                   ✓
//                                 </button>
//                                 <button
//                                   onClick={() => {
//                                     setPersonalMessageStudentId(null);
//                                     setPersonalMessageContent("");
//                                   }}
//                                   className="bg-red-100 text-red-700 border border-red-200 rounded font-bold px-2 py-1 text-xs hover:bg-red-200"
//                                 >
//                                   ✕
//                                 </button>
//                               </div>
//                             ) : (
//                               <div className="flex justify-end gap-2">
//                                 <button
//                                   onClick={() =>
//                                     setPersonalMessageStudentId(student._id)
//                                   }
//                                   className="text-gray-500 hover:text-blue-600 bg-gray-50 border border-gray-200 hover:border-blue-300 hover:bg-blue-50 p-2 rounded-lg transition shadow-sm"
//                                   title="Message"
//                                 >
//                                   💬
//                                 </button>

//                                 <Dialog.Root
//                                   open={reportStudentId === student._id}
//                                   onOpenChange={(open) =>
//                                     setReportStudentId(
//                                       open ? student._id : null,
//                                     )
//                                   }
//                                 >
//                                   <Dialog.Trigger asChild>
//                                     <button
//                                       disabled={!hasReportCard}
//                                       className={`p-2 rounded-lg transition shadow-sm border ${
//                                         hasReportCard
//                                           ? "text-gray-500 hover:text-green-600 bg-gray-50 border-gray-200 hover:border-green-300 hover:bg-green-50"
//                                           : "text-gray-300 bg-gray-50 border-gray-100 cursor-not-allowed"
//                                       }`}
//                                       title="View Report Card"
//                                     >
//                                       📄
//                                     </button>
//                                   </Dialog.Trigger>
//                                   <Dialog.Portal>
//                                     <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" />
//                                     <Dialog.Content className="fixed inset-4 md:inset-10 bg-white rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col">
//                                       <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
//                                         <Dialog.Title className="text-lg font-bold text-gray-800">
//                                           Report Card: {student.fullName}
//                                         </Dialog.Title>
//                                         <Dialog.Close asChild>
//                                           <button className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm transition">
//                                             ✕ Close
//                                           </button>
//                                         </Dialog.Close>
//                                       </div>
//                                       <div className="flex-1 overflow-y-auto p-4">
//                                         <ReportCardPage
//                                           studentId={student._id}
//                                         />
//                                       </div>
//                                     </Dialog.Content>
//                                   </Dialog.Portal>
//                                 </Dialog.Root>
//                               </div>
//                             )}
//                           </td>
//                         </tr>
//                       );
//                     })
//                   ) : (
//                     <tr>
//                       <td
//                         colSpan={5}
//                         className="text-center py-20 text-gray-400 font-medium"
//                       >
//                         <div className="text-4xl mb-3">📭</div>
//                         No students found.
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>

//             <div className="md:hidden flex flex-col gap-3">
//               {filteredStudents.length > 0 ? (
//                 filteredStudents.map((student) => {
//                   const hasReportCard = !!student.reportCardUrl;
//                   const hasClassTest = !!student.reportClassTestUrl;
//                   const hasNtse = !!student.reportNTSEUrl;
//                   const hasPt = !!student.reportPTUrl;
//                   const hasAnyDoc =
//                     hasReportCard || hasClassTest || hasNtse || hasPt;
//                   const currentStatus = sendStatuses[student._id];
//                   const isSelected = selectedStudentIds.includes(student._id);

//                   return (
//                     <div
//                       key={student._id}
//                       className={`bg-white rounded-xl shadow-sm border p-4 transition-colors ${
//                         isSelected
//                           ? "border-violet-400 bg-violet-50/20"
//                           : "border-gray-200"
//                       }`}
//                     >
//                       <div className="flex justify-between items-start mb-3">
//                         <div className="flex items-start gap-3">
//                           <input
//                             type="checkbox"
//                             checked={isSelected}
//                             onChange={(e) =>
//                               handleCheckboxChange(
//                                 student._id,
//                                 e.target.checked,
//                               )
//                             }
//                             className="mt-1 w-5 h-5 cursor-pointer rounded border-gray-300 text-violet-600 focus:ring-violet-500"
//                           />
//                           <div>
//                             <Link
//                               to={`/students/${student._id}`}
//                               className="font-bold text-gray-900 text-[16px] leading-tight block"
//                             >
//                               {student.fullName}
//                             </Link>
//                             <p className="text-xs text-gray-500 font-mono mt-0.5">
//                               ID: {student.studentId} • Roll:{" "}
//                               {student.rollNumber || "-"}
//                             </p>
//                           </div>
//                         </div>
//                       </div>

//                       <div className="bg-gray-50 border border-gray-100 rounded-lg p-2.5 mb-3 flex items-center justify-between">
//                         <div className="flex flex-col gap-1">
//                           <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">
//                             Docs Attached
//                           </span>
//                           {hasAnyDoc ? (
//                             <div className="flex gap-1">
//                               {hasReportCard && (
//                                 <span className="bg-violet-100 text-violet-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-violet-200">
//                                   RC
//                                 </span>
//                               )}
//                               {hasClassTest && (
//                                 <span className="bg-blue-100 text-blue-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-blue-200">
//                                   CT
//                                 </span>
//                               )}
//                               {hasNtse && (
//                                 <span className="bg-purple-100 text-purple-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-purple-200">
//                                   NTSE
//                                 </span>
//                               )}
//                               {hasPt && (
//                                 <span className="bg-teal-100 text-teal-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-teal-200">
//                                   PT
//                                 </span>
//                               )}
//                             </div>
//                           ) : (
//                             <span className="text-[11px] text-gray-400 italic">
//                               None
//                             </span>
//                           )}
//                         </div>
//                         <div className="text-right">
//                           <span className="text-[9px] text-gray-400 block mb-0.5">
//                             Last Updated
//                           </span>
//                           <span className="text-[11px] font-medium text-gray-600">
//                             {formatDate(student.updatedAt)}
//                           </span>
//                         </div>
//                       </div>

//                       {currentStatus && currentStatus !== "Idle" && (
//                         <div className="mb-3">
//                           <span
//                             className={`text-[10px] font-bold px-2 py-1 rounded-full ${
//                               currentStatus.includes("Sent")
//                                 ? "bg-green-50 text-green-700"
//                                 : currentStatus.includes("Failed")
//                                   ? "bg-red-50 text-red-700"
//                                   : "bg-yellow-50 text-yellow-700"
//                             }`}
//                           >
//                             Status: {currentStatus}
//                           </span>
//                         </div>
//                       )}

//                       <div className="flex gap-2 pt-2 border-t border-gray-100">
//                         <button
//                           onClick={() =>
//                             setPersonalMessageStudentId(student._id)
//                           }
//                           className="flex-1 flex justify-center items-center gap-1 text-blue-600 bg-blue-50 hover:bg-blue-100 py-2 rounded-lg text-sm font-bold transition"
//                         >
//                           💬 Msg
//                         </button>

//                         <Dialog.Root
//                           open={reportStudentId === student._id}
//                           onOpenChange={(open) =>
//                             setReportStudentId(open ? student._id : null)
//                           }
//                         >
//                           <Dialog.Trigger asChild>
//                             <button
//                               disabled={!hasReportCard}
//                               className={`flex-1 flex justify-center items-center gap-1 py-2 rounded-lg text-sm font-bold transition ${
//                                 hasReportCard
//                                   ? "text-green-600 bg-green-50 hover:bg-green-100"
//                                   : "text-gray-400 bg-gray-50 cursor-not-allowed"
//                               }`}
//                             >
//                               📄 Report
//                             </button>
//                           </Dialog.Trigger>
//                           <Dialog.Portal>
//                             <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" />
//                             <Dialog.Content className="fixed inset-2 bg-white rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col">
//                               <div className="p-3 bg-gray-50 border-b flex justify-between items-center">
//                                 <Dialog.Title className="text-sm font-bold text-gray-800 truncate pr-2">
//                                   Report: {student.fullName}
//                                 </Dialog.Title>
//                                 <Dialog.Close asChild>
//                                   <button className="bg-gray-200 text-gray-800 px-3 py-1.5 rounded-lg text-xs font-bold">
//                                     ✕ Close
//                                   </button>
//                                 </Dialog.Close>
//                               </div>
//                               <div className="flex-1 overflow-y-auto p-2">
//                                 <ReportCardPage studentId={student._id} />
//                               </div>
//                             </Dialog.Content>
//                           </Dialog.Portal>
//                         </Dialog.Root>
//                       </div>

//                       {personalMessageStudentId === student._id && (
//                         <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-lg flex flex-col gap-2">
//                           <div className="w-full bg-white border border-blue-200 rounded-lg overflow-hidden text-left">
//                             <ReactQuill
//                               theme="snow"
//                               value={personalMessageContent}
//                               onChange={setPersonalMessageContent}
//                               modules={quillModules}
//                               formats={quillFormats}
//                               placeholder="Write personal message..."
//                             />
//                           </div>
//                           <div className="flex justify-end gap-2">
//                             <button
//                               onClick={() => {
//                                 setPersonalMessageStudentId(null);
//                                 setPersonalMessageContent("");
//                               }}
//                               className="px-3 py-1.5 text-xs font-bold text-gray-500 bg-white border border-gray-200 rounded"
//                             >
//                               Cancel
//                             </button>
//                             <button
//                               onClick={() => sendPersonalMsg(student)}
//                               disabled={
//                                 isQuillEmpty(personalMessageContent) ||
//                                 !whatsappReady
//                               }
//                               className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 rounded disabled:opacity-50"
//                             >
//                               Send Message
//                             </button>
//                           </div>
//                         </div>
//                       )}
//                     </div>
//                   );
//                 })
//               ) : (
//                 <div className="text-center py-16 text-gray-400 font-medium bg-white rounded-xl border border-gray-200">
//                   <div className="text-4xl mb-3">📭</div>
//                   No students found for this class.
//                 </div>
//               )}
//             </div>
//           </>
//         ) : (
//           <div className="bg-white p-8 md:p-12 rounded-xl shadow-sm border border-gray-100 text-center flex flex-col items-center justify-center py-16 md:py-20">
//             <span className="text-5xl md:text-6xl text-gray-300">🎓</span>
//             <h2 className="text-lg md:text-xl font-bold text-gray-700 mt-4">
//               Select a Class
//             </h2>
//             <p className="text-sm text-gray-500 mt-1 max-w-sm">
//               Please select a class from the top dropdown to view students,
//               check document status, and manage WhatsApp reporting.
//             </p>
//           </div>
//         )}
//       </div>

//       {(() => {
//         let dependentSections = [];
//         if (newGrade) {
//           dependentSections = [
//             ...new Set(
//               allStudents
//                 .filter((s) => s.gradeLevel === newGrade)
//                 .map((s) => s.section),
//             ),
//           ]
//             .filter(Boolean)
//             .sort();
//         }

//         if (dependentSections.length === 0)
//           dependentSections = ["A", "B", "C", "D"];

//         return (
//           <Dialog.Root
//             open={isUpdateModalOpen}
//             onOpenChange={setIsUpdateModalOpen}
//           >
//             <Dialog.Portal>
//               <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" />
//               <Dialog.Content className="fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-2xl p-6 w-[90vw] max-w-md z-[60]">
//                 <Dialog.Title className="text-xl font-bold text-gray-800 mb-2">
//                   Promote / Update Class
//                 </Dialog.Title>
//                 <p className="text-sm text-gray-500 mb-5">
//                   You are updating the class for{" "}
//                   <strong className="text-violet-600">
//                     {selectedStudentIds.length}
//                   </strong>{" "}
//                   selected students.
//                 </p>

//                 <div className="flex flex-col gap-4 mb-6">
//                   <div>
//                     <label className="block text-sm font-bold text-gray-700 mb-1">
//                       New Class / Grade <span className="text-red-500">*</span>
//                     </label>
//                     <select
//                       value={newGrade}
//                       onChange={(e) => {
//                         setNewGrade(e.target.value);
//                         setNewSection("");
//                       }}
//                       className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 bg-white cursor-pointer"
//                     >
//                       <option value="" disabled>
//                         -- Select New Class --
//                       </option>
//                       {availableGrades.map((grade) => (
//                         <option key={grade} value={grade}>
//                           {grade}
//                         </option>
//                       ))}
//                     </select>
//                   </div>

//                   <div>
//                     <label className="block text-sm font-bold text-gray-700 mb-1">
//                       New Section{" "}
//                       <span className="text-gray-400 font-normal">
//                         (Optional)
//                       </span>
//                     </label>
//                     <select
//                       value={newSection}
//                       onChange={(e) => setNewSection(e.target.value)}
//                       disabled={!newGrade}
//                       className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 bg-white cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
//                     >
//                       <option value="">
//                         {!newGrade
//                           ? "Select a class first..."
//                           : "-- Select Section --"}
//                       </option>
//                       {dependentSections.map((sec) => (
//                         <option key={sec} value={sec}>
//                           {sec}
//                         </option>
//                       ))}
//                     </select>
//                   </div>
//                 </div>

//                 <div className="flex justify-end gap-3">
//                   <button
//                     onClick={() => setIsUpdateModalOpen(false)}
//                     className="px-4 py-2 text-sm font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
//                   >
//                     Cancel
//                   </button>
//                   <button
//                     onClick={submitBulkClassUpdate}
//                     className="px-4 py-2 text-sm font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-lg transition flex items-center gap-2"
//                   >
//                     Update Students
//                   </button>
//                 </div>
//               </Dialog.Content>
//             </Dialog.Portal>
//           </Dialog.Root>
//         );
//       })()}
//     </div>
//   );
// };

// export default StudentListPage;


import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import studentService from "../services/studentService";
import authService from "../services/authService";
import userService from "../services/userService";
import classService from "../services/classService";
import * as Dialog from "@radix-ui/react-dialog";
import ReportCardPage from "./ReportCardPage";
import { socket } from "../components/socket";
import { useSession } from "../context/SessionContext";
import toast from "react-hot-toast";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

// Run async workers with a fixed concurrency limit.
const runWithConcurrency = async (items, limit, worker) => {
  let nextIndex = 0;
  const runnerCount = Math.min(limit, items.length);
  const runners = Array.from({ length: runnerCount }, async () => {
    while (true) {
      const index = nextIndex++;
      if (index >= items.length) return;
      await worker(items[index], index);
    }
  });
  await Promise.all(runners);
};

// Generate PDF from report card DOM element using html2canvas + jsPDF
const generateReportCardPDF = async (studentId) => {
  // Wait for React to render the correct report type view before capturing
  for (let i = 0; i < 200; i++) {
    const element = document.getElementById(`printableArea-${studentId}`);
    if (element && element.children.length > 0) break;
    await new Promise((r) => setTimeout(r, 100));
  }

  const element = document.getElementById(`printableArea-${studentId}`);
  if (!element) {
    console.warn(`No printable area found for student ${studentId}`);
    return null;
  }

  // Clone element to avoid modifying original DOM
  const elementClone = element.cloneNode(true);
  elementClone.style.position = "relative";
  elementClone.style.visibility = "visible";
  elementClone.style.backgroundColor = "#ffffff";
  elementClone.style.width = "210mm";
  elementClone.style.maxWidth = "210mm";
  elementClone.style.boxSizing = "border-box";
  elementClone.style.overflow = "visible";
  document.body.appendChild(elementClone);

  let canvas;
  try {
    canvas = await html2canvas(elementClone, {
      scale: 1.5,
      backgroundColor: "#ffffff",
      logging: false,
      useCORS: true,
      scrollX: 0,
      scrollY: 0,
      foreignObjectRendering: false,
    });
  } finally {
    if (elementClone.parentNode) document.body.removeChild(elementClone);
  }

  const imgData = canvas.toDataURL("image/jpeg", 0.88);

  const pdf = new jsPDF({
    orientation: "p",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  // Fit the captured image inside one A4 page.
  const pdfWidth = 210;
  const pdfHeight = 297;
  const imgAspect = canvas.height / canvas.width;

  let finalWidth = pdfWidth;
  let finalHeight = finalWidth * imgAspect;

  if (finalHeight > pdfHeight) {
    finalHeight = pdfHeight;
    finalWidth = finalHeight / imgAspect;
  }

  pdf.addImage(imgData, "JPEG", 0, 0, finalWidth, finalHeight);
  const pdfDataUrl = pdf.output("datauristring");

  // Return pure base64 (strip data:application/pdf;base64, prefix)
  return pdfDataUrl.split(",")[1];
};

const StudentListPage = () => {
  const [currentUser] = useState(authService.getCurrentUser());
  const [allStudents, setAllStudents] = useState([]);
  const [selectedGrade, setSelectedGrade] = useState(
    () => localStorage.getItem("selectedGrade") || "",
  );
  const [availableGrades, setAvailableGrades] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("availableGrades") || "[]");
    } catch {
      return [];
    }
  });

  // 🌟 GLOBAL SESSION: shared via Navbar switcher (persisted in localStorage)
  const { currentSession: selectedSession, setCurrentSession: setSelectedSession, isPastSession } = useSession();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [reportStudentId, setReportStudentId] = useState(null);

  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [newGrade, setNewGrade] = useState("");
  const [newSection, setNewSection] = useState("");
  const [sectionsByGrade, setSectionsByGrade] = useState({});
  const [availableSections, setAvailableSections] = useState([]);

  const [sendStatuses, setSendStatuses] = useState({});
  const [customMessage, setCustomMessage] = useState("");
  const [whatsappReady, setWhatsappReady] = useState(false);
  const [personalMessageStudentId, setPersonalMessageStudentId] =
    useState(null);
  const [personalMessageContent, setPersonalMessageContent] = useState("");
  const [sendingPersonalId, setSendingPersonalId] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, sent: 0, failed: 0 });
  const [bulkActionType, setBulkActionType] = useState("");
  const [bulkReportType, setBulkReportType] = useState("reportCard");
  const [bulkCurrentName, setBulkCurrentName] = useState("");
  const [bulkSummary, setBulkSummary] = useState(null);
  const [hiddenReports, setHiddenReports] = useState([]);
  const pendingUploadsRef = useRef(new Map());

  const waitForDom = async (check, timeoutMs = 25000, intervalMs = 120) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const result = check();
      if (result) return result;
      await new Promise((r) => setTimeout(r, intervalMs));
    }
    return null;
  };

  const addHiddenReport = (studentId, reportType) => {
    const key = `${studentId}-${reportType}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setHiddenReports((prev) => [...prev, { key, studentId, reportType }]);
    return key;
  };

  const removeHiddenReport = (key) => {
    setHiddenReports((prev) => prev.filter((entry) => entry.key !== key));
  };

  const applyUploadedUrl = (studentId, url, viewType) => {
    if (!url) return;
    const fieldMap = {
      classTest: "reportClassTestUrl",
      ntseTest: "reportNTSEUrl",
      ptTest: "reportPTUrl",
      reportCard: "reportCardUrl",
    };
    const field = fieldMap[viewType];
    if (!field) return;
    setAllStudents((prev) =>
      prev.map((s) =>
        s._id === studentId ? { ...s, [field]: url, updatedAt: new Date().toISOString() } : s
      )
    );
  };

  const handleHiddenUploadResult = (studentId, err, url, viewType) => {
    if (!err && url) applyUploadedUrl(studentId, url, viewType);
    const resolver = pendingUploadsRef.current.get(studentId);
    if (!resolver) return;
    pendingUploadsRef.current.delete(studentId);
    resolver(err ? { ok: false, error: err } : { ok: true, url, viewType });
  };

  const formatDate = (dateString) => {
    if (!dateString) return "No Data";
    const options = { day: "2-digit", month: "short", year: "numeric" };
    return new Date(dateString).toLocaleDateString("en-IN", options);
  };

  const sortGrades = (grades = []) => {
    return [...grades].sort((a, b) =>
      String(a).localeCompare(String(b), undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    );
  };

  // The directory lists every student client-side, so a single capped request
  // silently hides whole classes once the total passes the page size.
  // Fetch page by page until the server reports everything is collected.
  const fetchAllStudents = async (pageSize = 500) => {
    const collected = [];
    let page = 1;
    let total = Infinity;

    while (collected.length < total) {
      const res = await studentService.getAllStudents({
        page,
        limit: pageSize,
      });
      const batch = res.data.data || [];
      total = res.data.total ?? collected.length + batch.length;

      if (batch.length === 0) break;

      collected.push(...batch);
      if (batch.length < pageSize) break;
      page += 1;
    }

    return collected;
  };

  useEffect(() => {
    if (selectedGrade) localStorage.setItem("selectedGrade", selectedGrade);
    else localStorage.removeItem("selectedGrade");
  }, [selectedGrade]);

  useEffect(() => {
    localStorage.setItem("availableGrades", JSON.stringify(availableGrades));
  }, [availableGrades]);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch(`${API_URL}/whatsapp/status`);
        const data = await res.json();
        setWhatsappReady(data.status === "connected");
      } catch (e) {
        setWhatsappReady(false);
      }
    };

    fetchStatus();

    socket.on("ready", () => setWhatsappReady(true));
    socket.on("disconnected", () => setWhatsappReady(false));
    socket.on("qr", () => setWhatsappReady(false));

    return () => {
      socket.off("ready");
      socket.off("disconnected");
      socket.off("qr");
    };
  }, []);

  const quillModules = {
    toolbar: [
      [{ header: [1, 2, false] }],
      ["bold", "italic", "underline"],
      [{ list: "ordered" }, { list: "bullet" }],
      ["blockquote"],
      ["clean"],
    ],
  };

  const quillFormats = [
    "header",
    "bold",
    "italic",
    "underline",
    "list",
    "blockquote",
  ];

  const htmlToWhatsappText = (html = "") => {
    const temp = document.createElement("div");
    temp.innerHTML = html;

    temp.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));

    temp.querySelectorAll("p").forEach((p) => {
      p.insertAdjacentText("beforeend", "\n\n");
    });

    temp.querySelectorAll("li").forEach((li) => {
      li.insertAdjacentText("afterbegin", "• ");
      li.insertAdjacentText("beforeend", "\n");
    });

    const text = temp.textContent || temp.innerText || "";
    return text.replace(/\n{3,}/g, "\n\n").trim();
  };

  const isQuillEmpty = (html = "") => {
    return !htmlToWhatsappText(html).trim();
  };

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch students AND all available grades in parallel
      const [allFetchedStudents, gradesRes] = await Promise.allSettled([
        fetchAllStudents(),
        classService.getAllGrades()
      ]);

      const students = allFetchedStudents.status === 'fulfilled' ? allFetchedStudents.value : [];
      setAllStudents(students);

      // Merge grades from API with grades from students (for fallback)
      const apiGrades = gradesRes.status === 'fulfilled' ? (gradesRes.value.data.data || []) : [];
      const studentGrades = students.map((s) => s.gradeLevel).filter(Boolean);
      const allMergedGrades = [...new Set([...apiGrades, ...studentGrades])];

      if (currentUser.role === "admin") {
        setAvailableGrades(sortGrades(allMergedGrades));
      } else {
        const profileRes = await userService.getProfile();
        const teacherGrades = [
          ...new Set(
            profileRes.data.subjectsTaught
              ?.map((a) => a.subject?.gradeLevel)
              .filter(Boolean) || [],
          ),
        ];
        setAvailableGrades(sortGrades(teacherGrades));
      }

      const extractedSections = [
        ...new Set(students.map((s) => s.section)),
      ]
        .filter(Boolean)
        .sort();

      if (extractedSections.length === 0) extractedSections.push("A", "B", "C");
      setAvailableSections(extractedSections);

      const initialStatuses = {};
      students.forEach((s) => {
        initialStatuses[s.id || s._id] = "Idle";
      });
      setSendStatuses(initialStatuses);
    } catch (err) {
      setError("Failed to load initial student data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [currentUser.role]);

  // Sections created in Class Management live in the Section collection, so
  // ask the server for them instead of guessing A/B/C/D. Cached per class.
  useEffect(() => {
    if (!newGrade || sectionsByGrade[newGrade]) return;

    let cancelled = false;
    classService
      .getAllSections(newGrade)
      .then((res) => {
        if (cancelled) return;
        const names = (res.data.data || [])
          .map((s) => (typeof s === "string" ? s : s.name))
          .filter(Boolean);
        setSectionsByGrade((prev) => ({ ...prev, [newGrade]: names }));
      })
      .catch(() => {
        if (!cancelled) setSectionsByGrade((prev) => ({ ...prev, [newGrade]: [] }));
      });

    return () => {
      cancelled = true;
    };
  }, [newGrade, sectionsByGrade]);

  // Managed sections plus any section already used by a student in the class.
  const sectionsForNewGrade = useMemo(() => {
    if (!newGrade) return [];

    const managed = sectionsByGrade[newGrade] || [];
    const fromStudents = allStudents
      .filter((s) => s.gradeLevel === newGrade)
      .map((s) => s.section)
      .filter(Boolean);

    return [...new Set([...managed, ...fromStudents])].sort((a, b) =>
      String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" })
    );
  }, [newGrade, sectionsByGrade, allStudents]);

  const filteredStudents = useMemo(() => {
    if (!selectedGrade) return [];
    return allStudents
      .filter((student) => student.gradeLevel === selectedGrade)
      .filter((student) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().toLowerCase();
        return (
          student.fullName.toLowerCase().includes(q) ||
          (student.studentId &&
            student.studentId.toString().toLowerCase().includes(q))
        );
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [selectedGrade, allStudents, searchQuery]);

  const handleCheckboxChange = (id, checked) => {
    setSelectedStudentIds((prev) =>
      checked ? [...prev, id] : prev.filter((x) => x !== id),
    );
  };

  const handleSelectAll = (checked) => {
    setSelectedStudentIds(checked ? filteredStudents.map((s) => s._id) : []);
  };

  const updateStatus = (id, status) => {
    setSendStatuses((prev) => ({ ...prev, [id]: status }));
  };

  const handleBulkGenerateReports = async () => {
    const validStudents = filteredStudents.filter((s) =>
      selectedStudentIds.includes(s._id),
    );
    if (validStudents.length === 0)
      return toast.error("Please select at least one student!");
    if (
      !window.confirm(
        `Auto-Upload ${bulkReportType === "all" ? "All Reports" : bulkReportType.charAt(0).toUpperCase() + bulkReportType.slice(1)} for ${validStudents.length} students for session ${selectedSession}?`,
      )
    )
      return;

    const REPORT_TYPE_MAP = {
      reportCard: "reportCard",
      classTest: "classTest",
      ntse: "ntseTest",
      ptTest: "ptTest",
    };

    const reportTypes = bulkReportType === "all"
      ? ["reportCard", "classTest", "ntseTest", "ptTest"]
      : [REPORT_TYPE_MAP[bulkReportType] || "reportCard"];

    const totalTasks = validStudents.length * reportTypes.length;
    let processedCount = 0;
    let successCount = 0;
    let failedCount = 0;

    setBulkActionType("upload");
    setIsBulkUploading(true);
    setBulkSummary(null);
    setBulkCurrentName("");
    setBulkProgress({ current: 0, total: totalTasks, sent: 0, failed: 0 });

    try {
      // Run 3 students in parallel. Report types for the same student stay
      // sequential so the trigger button id stays unique.
      await runWithConcurrency(validStudents, 3, async (student) => {
        for (const reportType of reportTypes) {
          setBulkCurrentName(student.fullName);
          updateStatus(student._id, `${reportType}: Generating ⏳`);
          const hiddenKey = addHiddenReport(student._id, reportType);

          const btn = await waitForDom(
            () => document.getElementById(`trigger-upload-${student._id}`),
            25000
          );

          if (!btn) {
            failedCount++;
            updateStatus(student._id, `${reportType}: Failed ✗`);
          } else {
            updateStatus(student._id, `${reportType}: Uploading ☁️`);
            const result = await new Promise((resolve) => {
              let settled = false;
              const finish = (res) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                if (pendingUploadsRef.current.get(student._id) === finish) {
                  pendingUploadsRef.current.delete(student._id);
                }
                resolve(res);
              };
              const timer = setTimeout(() => {
                finish({ ok: false, error: new Error("Upload timed out") });
              }, 90000);
              pendingUploadsRef.current.set(student._id, finish);
              btn.click();
            });

            if (result.ok) {
              successCount++;
              updateStatus(student._id, `${reportType}: Uploaded ✓`);
            } else {
              failedCount++;
              updateStatus(student._id, `${reportType}: Failed ✗`);
            }
          }

          removeHiddenReport(hiddenKey);
          processedCount++;
          setBulkProgress({
            current: processedCount,
            total: totalTasks,
            sent: successCount,
            failed: failedCount,
          });
          await new Promise((r) => setTimeout(r, 80));
        }
      });
    } finally {
      setHiddenReports([]);
      pendingUploadsRef.current.clear();
      setIsBulkUploading(false);
      setBulkCurrentName("");
    }

    setBulkSummary({
      title: "Upload Complete",
      total: totalTasks,
      success: successCount,
      failed: failedCount,
    });

    if (failedCount > 0) {
      toast.error(`Upload finished: ${successCount} uploaded, ${failedCount} failed.`);
    } else {
      toast.success(`Upload complete: ${successCount} report(s) uploaded.`);
    }
  };

  const handleBulkDelete = async () => {
    const validStudents = filteredStudents.filter((s) =>
      selectedStudentIds.includes(s.id || s._id),
    );
    if (validStudents.length === 0)
      return toast.error("No valid students selected.");

    const count = validStudents.length;
    if (
      !window.confirm(
        `⚠️ Are you sure you want to PERMANENTLY DELETE ${count} student${count > 1 ? "s" : ""}?\n\nThis action cannot be undone!`,
      )
    )
      return;

    try {
      setLoading(true);
      const res = await studentService.bulkDeleteStudents({
        studentIds: validStudents.map((s) => s.id || s._id),
      });

      toast.success(res.data?.message || `${count} students deleted.`);
      setSelectedStudentIds([]);
      await loadInitialData();
    } catch (err) {
      console.error("Bulk Delete Error:", err);
      toast.error(
        err.response?.data?.message || "Failed to delete students.",
      );
    } finally {
      setLoading(false);
    }
  };

  const submitBulkClassUpdate = async () => {
    if (!newGrade.trim()) return toast.error("Please select the new class!");

    const validStudents = filteredStudents.filter((s) =>
      selectedStudentIds.includes(s.id || s._id),
    );
    if (validStudents.length === 0)
      return toast.error("No valid students selected.");

    if (
      !window.confirm(
        `Are you sure you want to move ${validStudents.length} students to ${newGrade}-${newSection || "A"}?`,
      )
    )
      return;

    try {
      setLoading(true);

      const token = JSON.parse(localStorage.getItem("user"))?.token;
      if (!token)
        throw new Error("No authentication token found. Please login again.");

      const promotedGrade = newGrade.trim();

      const res = await fetch(`${API_URL}/students/bulk-update-class`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentIds: validStudents.map((s) => s.id || s._id),
          newGradeLevel: promotedGrade,
          newSection: newSection.trim() || "A",
        }),
      });

      const textResponse = await res.text();
      let data;
      try {
        data = JSON.parse(textResponse);
      } catch (e) {
        throw new Error("Server returned an invalid response.");
      }

      if (res.ok && data.success !== false) {
        setAvailableGrades((prev) =>
          sortGrades([
            ...new Set([...prev, selectedGrade, promotedGrade].filter(Boolean)),
          ]),
        );

        toast.success(data.message || "Classes updated successfully!");
        setIsUpdateModalOpen(false);
        setSelectedStudentIds([]);
        setSelectedGrade(promotedGrade);
        setNewGrade("");
        setNewSection("");
        await loadInitialData();
      } else {
        toast.error(data.message || "Failed to update classes");
      }
    } catch (err) {
      console.error("Bulk Update Error:", err);
      toast.error(err.message || "Network error. Could not update.");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkPrint = async () => {
    const validStudents = filteredStudents.filter((s) =>
      selectedStudentIds.includes(s._id),
    );
    if (validStudents.length === 0)
      return toast.error("Please select students to print!");
    if (
      !window.confirm(
        `Generate Print Preview for ${validStudents.length} students for session ${selectedSession}?`,
      )
    )
      return;

    const originalMeta = document.querySelector("meta[name=viewport]");
    const newMeta = document.createElement("meta");
    newMeta.name = "viewport";
    newMeta.content = "width=1200";
    document.head.appendChild(newMeta);
    if (originalMeta) originalMeta.remove();

    setBulkActionType("print");
    setIsBulkUploading(true);
    setBulkSummary(null);
    setBulkCurrentName("");
    setBulkProgress({ current: 0, total: validStudents.length, sent: 0, failed: 0 });

    let combinedHTML = "";

    for (let i = 0; i < validStudents.length; i++) {
      const student = validStudents[i];
      setBulkCurrentName(student.fullName);
      setBulkProgress({ current: i + 1, total: validStudents.length, sent: 0, failed: 0 });
      updateStatus(student._id, "Preparing Print ⏳");

      const hiddenKey = addHiddenReport(student._id, "reportCard");

      const printArea = await waitForDom(() => {
        const el = document.getElementById(`printableArea-${student._id}`);
        return el && el.children.length > 0 ? el : null;
      }, 20000);

      if (printArea) {
        await new Promise((r) => setTimeout(r, 100));
        combinedHTML += `
  <div class="print-page-wrapper" style="page-break-after: always;">
    ${printArea.outerHTML}
  </div>
`;
        updateStatus(student._id, "Print Ready ✓");
      } else {
        updateStatus(student._id, "Failed ✗");
      }

      removeHiddenReport(hiddenKey);
      await new Promise((r) => setTimeout(r, 80));
    }

    document.head.removeChild(newMeta);
    if (originalMeta) document.head.appendChild(originalMeta);

    setIsBulkUploading(false);
    setBulkCurrentName("");

    if (combinedHTML) {
      let styles = "";
      for (const sheet of document.styleSheets) {
        try {
          styles += Array.from(sheet.cssRules)
            .map((rule) => rule.cssText)
            .join("\n");
        } catch (e) {}
      }

      const printWindow = window.open("", "", "height=800,width=1200");
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Bulk Print Reports</title>
              <meta name="viewport" content="width=900">
              <style>${styles}</style>
              <style>
                @page {
                  size: A4 portrait;
                  margin: 0;
                }
                html, body {
                  margin: 0 !important;
                  padding: 0 !important;
                  background: #ffffff !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                  display: block !important;
                }
                .print-page-wrapper {
                  width: 210mm !important;
                  min-height: 297mm !important;
                  margin: 0 auto !important;
                  page-break-after: always !important;
                  break-after: page !important;
                  display: block !important;
                }
                .sheet-paper {
                  width: 210mm !important;
                  min-height: 297mm !important;
                  page-break-after: always !important;
                  break-after: page !important;
                  display: block !important;
                }
                .no-print {
                  display: none !important;
                }
              </style>
            </head>
            <body>
              ${combinedHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        setTimeout(() => {
          printWindow.focus();
          printWindow.print();
        }, 2000);
      } else {
        alert("Popup blocked! Please allow popups in your browser.");
      }
    }
  };

  const processBroadcast = async (reportType, labelName, payloadFn) => {
    const validStudents = filteredStudents.filter((s) =>
      selectedStudentIds.includes(s._id),
    );
    if (validStudents.length === 0) return toast.error("No students selected.");
    if (!whatsappReady) {
      return toast.error("WhatsApp is not connected. Please scan the QR code first.");
    }
    if (
      !window.confirm(`Send ${labelName} to ${validStudents.length} parents?`)
    )
      return;

    const sessionId = `bulk_${Date.now()}`;
    const needsPdf = ["reportCard", "classTest", "ntse", "ptTest"].includes(reportType);
    const hiddenType =
      reportType === "ntse" ? "ntseTest" :
      reportType === "ptTest" ? "ptTest" :
      reportType === "classTest" ? "classTest" :
      "reportCard";

    setBulkActionType("send");
    setIsBulkUploading(true);
    setBulkSummary(null);
    setBulkCurrentName("");
    setBulkProgress({ current: 0, total: validStudents.length, sent: 0, failed: 0 });
    validStudents.forEach((s) =>
      updateStatus(s._id, `${labelName}: Preparing ⏳`),
    );

    try {
      // Render and capture PDFs for 3 students at a time.
      const allPayloads = new Array(validStudents.length);
      let preparedCount = 0;

      await runWithConcurrency(validStudents, 3, async (student, index) => {
        let pdfData = null;
        if (needsPdf) {
          const hiddenKey = addHiddenReport(student._id, hiddenType);
          try {
            await waitForDom(() => {
              const el = document.getElementById(`printableArea-${student._id}`);
              return el && el.children.length > 0 ? el : null;
            }, 25000);
            await new Promise((r) => setTimeout(r, 120));
            pdfData = await generateReportCardPDF(student._id);
          } catch (err) {
            console.error(`PDF generation failed for ${student.fullName}:`, err);
          } finally {
            removeHiddenReport(hiddenKey);
          }
        }

        const payload = await payloadFn(student, pdfData);
        allPayloads[index] = payload.students[0];
        preparedCount++;
        setBulkCurrentName(student.fullName);
        setBulkProgress({
          current: preparedCount,
          total: validStudents.length,
          sent: 0,
          failed: 0,
        });
        updateStatus(student._id, `${labelName}: Queued`);
        await new Promise((r) => setTimeout(r, 50));
      });

      const res = await fetch(`${API_URL}/whatsapp/send-report-links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          students: allPayloads,
          sessionId,
          delayMs: 1000, // 1 second gap between messages
        }),
      });

      const startData = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(startData.message || `Server error: ${res.status}`);
      }

      // Poll progress until complete
      let pollCount = 0;
      const maxPolls = 1200; // ~12 minutes at 600ms polling
      let progress = {
        current: 0,
        total: validStudents.length,
        sent: 0,
        failed: 0,
        status: "processing",
        results: [],
      };

      while (pollCount < maxPolls) {
        await new Promise((r) => setTimeout(r, 600));
        pollCount++;
        try {
          const progRes = await fetch(`${API_URL}/whatsapp/import-progress/${sessionId}`);
          if (!progRes.ok) continue;
          progress = await progRes.json();
        } catch {
          continue;
        }

        setBulkProgress({
          current: progress.current || 0,
          total: progress.total || validStudents.length,
          sent: progress.sent || 0,
          failed: progress.failed || 0,
        });

        if (progress.results) {
          progress.results.forEach((r) => {
            updateStatus(
              r.studentId,
              r.status === "sent"
                ? `${labelName}: Sent ✓`
                : `${labelName}: Failed ✗`,
            );
          });
        }

        if (progress.status === "completed") break;
      }

      const sent = progress.sent || 0;
      const failed = progress.failed || 0;
      setIsBulkUploading(false);
      setBulkCurrentName("");
      setBulkSummary({
        title: `${labelName} Send Complete`,
        total: validStudents.length,
        success: sent,
        failed,
      });

      if (failed > 0) {
        toast.error(`${labelName}: ${sent} sent, ${failed} failed.`);
      } else {
        toast.success(`${labelName}: ${sent}/${validStudents.length} sent successfully.`);
      }
    } catch (err) {
      console.error("Bulk broadcast error:", err);
      setHiddenReports([]);
      setIsBulkUploading(false);
      setBulkCurrentName("");
      setBulkSummary({
        title: `${labelName} Send Failed`,
        total: validStudents.length,
        success: 0,
        failed: validStudents.length,
        error: err.message,
      });
      toast.error(`${labelName} failed: ${err.message}`);
    }
  };

  const sendReportCardsToParents = () => {
    processBroadcast("reportCard", "Report Card", async (student, pdfData) => {
      const msg = `Dear ${student.parentContact?.parentName || "Parent"},\n\nGreetings from Aneja Kiddos School.\n\nWe are pleased to share the academic report card for your ward, *${student.fullName}* for session *${selectedSession}*.\n\n*Student Details:*\n• Class: ${student.gradeLevel || "N/A"}\n• Section: ${student.section || "N/A"}\n\nPlease find the detailed report card attached with this message. We encourage you to review the academic progress and reach out to the class teacher for any queries.\n\nWarm regards,\n*Administration*\n*Aneja Kiddos School*`;

      return {
        students: [
          {
            id: student._id,
            fullName: student.fullName,
            parentName: student.parentContact?.parentName,
            parentPhone: student.parentContact?.phone,
            pdfData,
            reportLink: student.reportCardUrl,
            reportType: "reportCard",
            message: msg,
          },
        ],
      };
    });
  };

  const sendClassTestReportsToParents = () => {
    processBroadcast("classTest", "Class Test", async (student, pdfData) => {
      const msg = `Dear ${student.parentContact?.parentName || "Parent"},\n\nGreetings from Aneja Kiddos School.\n\nPlease find attached the recent *Class Test Report* for your ward.\n\n*Student Details:*\n• Name: *${student.fullName}*\n• Class: ${student.gradeLevel || "N/A"}\n• Section: ${student.section || "N/A"}\n• Session: ${selectedSession}\n\nWe encourage you to review the scores to track their continuous academic progress. If you have any concerns, please feel free to connect with the respective subject teachers.\n\nWarm regards,\n*Administration*\n*Aneja Kiddos School*`;

      return {
        students: [
          {
            id: student._id,
            fullName: student.fullName,
            parentName: student.parentContact?.parentName,
            parentPhone: student.parentContact?.phone,
            pdfData,
            reportLink: student.reportClassTestUrl,
            reportType: "classTest",
            message: msg,
          },
        ],
      };
    });
  };

  const sendNtseReportsToParents = () => {
    processBroadcast("ntse", "NTSE", async (student, pdfData) => {
      const msg = `Dear ${student.parentContact?.parentName || "Parent"},\n\nGreetings from Aneja Kiddos School.\n\nWe are sharing the attached *NTSE (National Talent Search Examination) Report* for your ward.\n\n*Student Details:*\n• Name: *${student.fullName}*\n• Class: ${student.gradeLevel || "N/A"}\n• Section: ${student.section || "N/A"}\n• Session: ${selectedSession}\n\nThis assessment helps us gauge their aptitude for competitive environments. Kindly go through the detailed report attached herewith.\n\nWarm regards,\n*Administration*\n*Aneja Kiddos School*`;

      return {
        students: [
          {
            id: student._id,
            fullName: student.fullName,
            parentName: student.parentContact?.parentName,
            parentPhone: student.parentContact?.phone,
            pdfData,
            reportLink: student.reportNTSEUrl,
            reportType: "ntse",
            message: msg,
          },
        ],
      };
    });
  };

  const sendPtReportsToParents = () => {
    processBroadcast("ptTest", "PT Test", async (student, pdfData) => {
      const msg = `Dear ${student.parentContact?.parentName || "Parent"},\n\nGreetings from Aneja Kiddos School.\n\nPlease find attached the *Periodic Test (PT) Report* for your ward.\n\n*Student Details:*\n• Name: *${student.fullName}*\n• Class: ${student.gradeLevel || "N/A"}\n• Section: ${student.section || "N/A"}\n• Session: ${selectedSession}\n\nPeriodic assessments are crucial for identifying areas of improvement and strengths. We request you to review the attached document and guide them accordingly at home.\n\nWarm regards,\n*Administration*\n*Aneja Kiddos School*`;

      return {
        students: [
          {
            id: student._id,
            fullName: student.fullName,
            parentName: student.parentContact?.parentName,
            parentPhone: student.parentContact?.phone,
            pdfData,
            reportLink: student.reportPTUrl,
            reportType: "ptTest",
            message: msg,
          },
        ],
      };
    });
  };

  const sendCustomBulk = () => {
    const formattedMessage = htmlToWhatsappText(customMessage);

    if (!formattedMessage.trim()) {
      return toast.error("Please enter a custom message!");
    }

    processBroadcast("custom", "Custom Msg", (student) => ({
      students: [
        {
          id: student._id,
          fullName: student.fullName,
          parentName: student.parentContact?.parentName,
          parentPhone: student.parentContact?.phone,
          reportType: "custom",
          message: formattedMessage,
        },
      ],
    }));
  };

  const sendPersonalMsg = async (student) => {
    const formattedMessage = htmlToWhatsappText(personalMessageContent);

    if (!formattedMessage.trim()) return;
    if (sendingPersonalId) return;

    setSendingPersonalId(student._id);
    try {
      updateStatus(student._id, "Personal: Sending...");

      const payload = {
        students: [
          {
            id: student._id,
            parentPhone: student.parentContact?.phone,
            message: formattedMessage,
          },
        ],
      };

      const res = await fetch(`${API_URL}/whatsapp/send-personal-message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      updateStatus(
        student._id,
        res.ok ? "Personal: Sent ✓" : "Personal: Failed ✗",
      );

      if (res.ok) {
        setPersonalMessageStudentId(null);
        setPersonalMessageContent("");
        toast.success("Message sent successfully");
      } else {
        toast.error(data.message || "Failed to send message");
      }
    } catch {
      updateStatus(student._id, "Personal: Failed ✗");
      toast.error("Failed to send message");
    } finally {
      setSendingPersonalId(null);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center mt-20">
        <div className="w-10 h-10 border-4 border-violet-100 border-t-violet-600 rounded-full animate-spin"></div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 pb-20 p-3 md:p-8 animate-fade-in">
      {hiddenReports.map((entry) => (
        <div
          key={entry.key}
          style={{
            position: "fixed",
            top: 0,
            left: "-99999px",
            zIndex: -999,
            width: "900px",
            minWidth: "900px",
            maxWidth: "900px",
            backgroundColor: "white",
            overflow: "hidden",
          }}
        >
          <ReportCardPage
            studentId={entry.studentId}
            isAutoUploadMode={true}
            academicYear={selectedSession}
            reportType={entry.reportType}
            onUploadSuccess={(err, url, viewType) =>
              handleHiddenUploadResult(entry.studentId, err, url, viewType)
            }
          />
        </div>
      ))}

      {(isBulkUploading || bulkSummary) &&
        createPortal(
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex flex-col items-center justify-center px-4">
            <div className="bg-white p-7 rounded-2xl text-center shadow-2xl w-full max-w-sm">
              {isBulkUploading ? (
                <>
                  <div className="w-16 h-16 border-4 border-violet-100 border-t-violet-600 rounded-full animate-spin mx-auto mb-4"></div>
                  <h3 className="text-gray-900 font-extrabold text-xl mb-1">
                    {bulkActionType === "upload"
                      ? "Uploading Reports..."
                      : bulkActionType === "send"
                        ? "Sending Reports..."
                        : "Preparing Print..."}
                  </h3>
                  <p className="text-gray-500 font-medium text-sm mb-1">
                    Session: {selectedSession}
                  </p>
                  {bulkCurrentName && (
                    <p className="text-violet-600 font-bold text-xs mb-3 truncate">
                      {bulkCurrentName}
                    </p>
                  )}

                  <div className="bg-gray-100 rounded-full h-3 w-full overflow-hidden mb-2">
                    <div
                      className="bg-violet-600 h-full transition-all duration-300"
                      style={{
                        width: `${bulkProgress.total ? Math.min(100, (bulkProgress.current / bulkProgress.total) * 100) : 0}%`,
                      }}
                    ></div>
                  </div>
                  <p className="text-violet-600 font-extrabold text-sm">
                    {bulkProgress.current} / {bulkProgress.total} Processed
                  </p>

                  {bulkActionType === "send" && (
                    <div className="flex justify-center gap-2 mt-3 text-[11px] font-bold">
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1 rounded-full">
                        Sent: {bulkProgress.sent || 0}
                      </span>
                      <span className="bg-red-50 text-red-700 border border-red-100 px-3 py-1 rounded-full">
                        Failed: {bulkProgress.failed || 0}
                      </span>
                    </div>
                  )}

                  <p className="text-[11px] text-gray-400 mt-4">
                    Please keep this window open until it finishes.
                  </p>
                </>
              ) : (
                <>
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border ${
                      bulkSummary.failed > 0
                        ? "bg-amber-50 border-amber-200 text-amber-600"
                        : "bg-emerald-50 border-emerald-200 text-emerald-600"
                    }`}
                  >
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-gray-900 font-extrabold text-xl mb-1">
                    {bulkSummary.title}
                  </h3>
                  <p className="text-gray-500 font-medium text-xs mb-4">
                    Total: {bulkSummary.total}
                  </p>
                  <div className="flex justify-center gap-2 mb-4 text-xs font-bold">
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-4 py-2 rounded-xl">
                      Success: {bulkSummary.success}
                    </span>
                    <span className="bg-red-50 text-red-700 border border-red-100 px-4 py-2 rounded-xl">
                      Failed: {bulkSummary.failed}
                    </span>
                  </div>
                  {bulkSummary.error && (
                    <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4 break-words">
                      {bulkSummary.error}
                    </p>
                  )}
                  <button
                    onClick={() => setBulkSummary(null)}
                    className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm py-2.5 rounded-xl transition"
                  >
                    Close
                  </button>
                </>
              )}
            </div>
          </div>,
          document.body
        )}

      <div className="max-w-[1300px] mx-auto space-y-4 md:space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100 gap-4">
          <div className="flex items-center justify-between w-full sm:w-auto gap-3">
            <h1 className="text-xl md:text-2xl font-extrabold text-gray-800">
              Student Directory
            </h1>
            <div
              className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
                whatsappReady
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {whatsappReady ? "● WA Online" : "● WA Offline"}
            </div>
          </div>

          <div className="flex flex-row w-full sm:w-auto gap-2">
            {currentUser.role === "admin" && (
              <>
                <Link
                  to="/students/add"
                  className="flex-1 sm:flex-none text-center bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold py-2 md:py-1.5 px-4 rounded-lg transition-all"
                >
                  + Add
                </Link>
                <Link
                  to="/students/import"
                  className="flex-1 sm:flex-none text-center bg-gray-800 hover:bg-gray-900 text-white text-sm font-bold py-2 md:py-1.5 px-4 rounded-lg transition-all"
                >
                  📊 Import
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <span className="text-sm font-bold text-gray-500 uppercase whitespace-nowrap">
              Class:
            </span>
            <select
              value={selectedGrade}
              onChange={(e) => {
                setSelectedGrade(e.target.value);
                setSelectedStudentIds([]);
              }}
              className="w-full md:w-40 border border-gray-300 rounded-lg p-2.5 md:p-2 text-sm font-semibold focus:ring-2 focus:ring-violet-500 outline-none cursor-pointer bg-gray-50"
            >
              <option value="">-- Select --</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <span className="text-sm font-bold text-gray-500 uppercase whitespace-nowrap">
              Session:
            </span>
            <span className="text-sm font-bold text-violet-700 bg-violet-50 border border-violet-100 rounded-lg px-3 py-2 whitespace-nowrap">
              {selectedSession}
              {isPastSession && " ⚠️"}
            </span>
          </div>

          {selectedGrade && (
            <div className="relative w-full md:w-72">
              <input
                type="text"
                placeholder="Search Name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full border border-gray-300 rounded-lg py-2.5 md:py-2 px-3 text-sm focus:ring-2 focus:ring-violet-500 outline-none bg-gray-50"
              />
            </div>
          )}
        </div>

        {selectedGrade && selectedStudentIds.length > 0 && (
          <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center justify-between w-full sm:w-auto">
              <span className="text-indigo-800 font-bold text-xs bg-white px-3 py-1.5 rounded-full shadow-sm whitespace-nowrap border border-indigo-100">
                {selectedStudentIds.length} Selected • {selectedSession}
              </span>

              <label className="sm:hidden flex items-center gap-2 text-xs font-bold text-indigo-700">
                <input
                  type="checkbox"
                  className="rounded text-violet-600 focus:ring-violet-500"
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  checked={
                    filteredStudents.length > 0 &&
                    filteredStudents.every((s) =>
                      selectedStudentIds.includes(s._id),
                    )
                  }
                />
                Select All
              </label>
            </div>

            <div className="flex flex-row overflow-x-auto w-full pb-2 sm:pb-0 gap-2 custom-scrollbar">
              <button
                onClick={handleBulkPrint}
                disabled={isBulkUploading}
                className="bg-white hover:bg-gray-100 text-gray-800 text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap shadow-sm border border-gray-200 flex items-center gap-1"
              >
                🖨️ Bulk Print
              </button>

              <button
                onClick={handleBulkGenerateReports}
                disabled={isBulkUploading}
                className="bg-black hover:bg-gray-800 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap shadow-sm border border-gray-900 flex items-center gap-1"
              >
                ⚡ Auto-Upload
              </button>

              <div className="flex items-center gap-2 min-w-auto">
                <label className="text-xs font-bold text-gray-600 whitespace-nowrap">
                  Report:
                </label>
                <select
                  value={bulkReportType}
                  onChange={(e) => setBulkReportType(e.target.value)}
                  disabled={isBulkUploading}
                  className="text-xs font-bold bg-white border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:ring-2 focus:ring-violet-500 outline-none min-w-[140px]"
                >
                  <option value="reportCard">Report Card</option>
                  <option value="classTest">Class Test</option>
                  <option value="ntse">NTSE</option>
                  <option value="ptTest">PT Test</option>
                  <option value="all">All Reports</option>
                </select>
              </div>

              {(currentUser.role === "admin" ||
                currentUser.role === "principal") && (
                <button
                  onClick={() => {
                    // Always refetch, so sections added in Class Management
                    // since this page loaded show up here.
                    setSectionsByGrade({});
                    setIsUpdateModalOpen(true);
                  }}
                  disabled={isBulkUploading}
                  className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap shadow-sm border border-orange-600 flex items-center gap-1"
                >
                  🔄 Promote / Update Class
                </button>
              )}

              {currentUser.role === "admin" && (
                <button
                  onClick={handleBulkDelete}
                  disabled={isBulkUploading}
                  className="bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap shadow-sm border border-red-600 flex items-center gap-1"
                >
                  🗑️ Delete Selected
                </button>
              )}

              <div className="w-px bg-indigo-200 shrink-0 mx-1 hidden sm:block h-6"></div>

              <div className="min-w-[320px] max-w-[520px] bg-white rounded-lg border border-indigo-200 overflow-hidden">
                <ReactQuill
                  theme="snow"
                  value={customMessage}
                  onChange={setCustomMessage}
                  modules={quillModules}
                  formats={quillFormats}
                  placeholder="Type custom message..."
                />
              </div>

              <button
                onClick={sendCustomBulk}
                disabled={!whatsappReady || isQuillEmpty(customMessage)}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
              >
                💬 Send
              </button>

              <div className="w-px bg-indigo-200 shrink-0 mx-1 hidden sm:block"></div>

              <button
                onClick={sendReportCardsToParents}
                disabled={!whatsappReady}
                className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
              >
                Report Card
              </button>
              <button
                onClick={sendClassTestReportsToParents}
                disabled={!whatsappReady}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
              >
                Class Test
              </button>
              <button
                onClick={sendNtseReportsToParents}
                disabled={!whatsappReady}
                className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
              >
                NTSE
              </button>
              <button
                onClick={sendPtReportsToParents}
                disabled={!whatsappReady}
                className="bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
              >
                PT
              </button>
            </div>
          </div>
        )}

        {selectedGrade ? (
          <>
            <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4 w-10 text-center">
                      <input
                        type="checkbox"
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        checked={
                          filteredStudents.length > 0 &&
                          filteredStudents.every((s) =>
                            selectedStudentIds.includes(s._id),
                          )
                        }
                        className="cursor-pointer rounded text-violet-600 focus:ring-violet-500"
                      />
                    </th>
                    <th className="py-3 px-4 font-bold text-gray-700">
                      Student Detail
                    </th>
                    <th className="py-3 px-4 font-bold text-gray-700 text-center">
                      Attached Documents
                    </th>
                    <th className="py-3 px-2 font-bold text-gray-700 text-center w-32">
                      WA Status
                    </th>
                    <th className="py-3 px-4 font-bold text-gray-700 text-right">
                      Quick Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStudents.length > 0 ? (
                    filteredStudents.map((student) => {
                      const hasReportCard = !!student.reportCardUrl;
                      const hasClassTest = !!student.reportClassTestUrl;
                      const hasNtse = !!student.reportNTSEUrl;
                      const hasPt = !!student.reportPTUrl;
                      const hasAnyDoc =
                        hasReportCard || hasClassTest || hasNtse || hasPt;
                      const currentStatus = sendStatuses[student._id];

                      return (
                        <tr
                          key={student._id}
                          className="hover:bg-violet-50/50 transition-colors"
                        >
                          <td className="py-4 px-4 text-center">
                            <input
                              type="checkbox"
                              checked={selectedStudentIds.includes(student._id)}
                              onChange={(e) =>
                                handleCheckboxChange(
                                  student._id,
                                  e.target.checked,
                                )
                              }
                              className="cursor-pointer rounded text-violet-600 focus:ring-violet-500 w-4 h-4"
                            />
                          </td>

                          <td className="py-4 px-4">
                            <Link
                              to={`/students/${student._id}`}
                              className="font-bold text-gray-900 hover:text-violet-600 block text-[15px]"
                            >
                              {student.fullName}
                            </Link>
                            <div className="text-xs text-gray-500 font-mono mt-1 bg-gray-100 inline-block px-2 py-0.5 rounded">
                              ID: {student.studentId} • Roll:{" "}
                              {student.rollNumber || "-"}
                            </div>
                          </td>

                          <td className="py-4 px-4 text-center">
                            <div className="flex flex-col gap-1 items-center justify-center bg-gray-50 border border-gray-100 rounded-lg p-2 min-w-[140px]">
                              {hasAnyDoc ? (
                                <>
                                  <div className="flex flex-wrap justify-center gap-1 w-full">
                                    {hasReportCard && (
                                      <span
                                        className="bg-violet-100 text-violet-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-violet-200"
                                        title="Report Card"
                                      >
                                        RC
                                      </span>
                                    )}
                                    {hasClassTest && (
                                      <span
                                        className="bg-blue-100 text-blue-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-blue-200"
                                        title="Class Test"
                                      >
                                        CT
                                      </span>
                                    )}
                                    {hasNtse && (
                                      <span
                                        className="bg-purple-100 text-purple-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-purple-200"
                                        title="NTSE Report"
                                      >
                                        NTSE
                                      </span>
                                    )}
                                    {hasPt && (
                                      <span
                                        className="bg-teal-100 text-teal-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-teal-200"
                                        title="Periodic Test"
                                      >
                                        PT
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-gray-500 flex items-center gap-1 font-medium mt-1">
                                    🗓️ {formatDate(student.updatedAt)}
                                  </span>
                                </>
                              ) : (
                                <span className="text-gray-400 text-[11px] italic py-1">
                                  No Docs Uploaded
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-4 px-2 text-center">
                            {currentStatus && currentStatus !== "Idle" && (
                              <span
                                className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                                  currentStatus.includes("Sent")
                                    ? "bg-green-50 text-green-700 border-green-200"
                                    : currentStatus.includes("Failed")
                                      ? "bg-red-50 text-red-700 border-red-200"
                                      : "bg-yellow-50 text-yellow-700 border-yellow-200"
                                }`}
                              >
                                {currentStatus}
                              </span>
                            )}
                          </td>

                          <td className="py-4 px-4 text-right">
                            {personalMessageStudentId === student._id ? (
                              <div className="flex items-center gap-1 justify-end">
                                <div className="w-[340px] bg-white border border-violet-300 rounded-lg overflow-hidden text-left">
                                  <ReactQuill
                                    theme="snow"
                                    value={personalMessageContent}
                                    onChange={setPersonalMessageContent}
                                    modules={quillModules}
                                    formats={quillFormats}
                                    placeholder="Write personal message..."
                                  />
                                </div>
                                <button
                                  onClick={() => sendPersonalMsg(student)}
                                  disabled={
                                    isQuillEmpty(personalMessageContent) ||
                                    !whatsappReady ||
                                    sendingPersonalId === student._id
                                  }
                                  className="bg-green-100 text-green-700 border border-green-200 rounded font-bold px-2 py-1 text-xs hover:bg-green-200 disabled:opacity-50"
                                >
                                  {sendingPersonalId === student._id ? "..." : "✓"}
                                </button>
                                <button
                                  onClick={() => {
                                    setPersonalMessageStudentId(null);
                                    setPersonalMessageContent("");
                                  }}
                                  className="bg-red-100 text-red-700 border border-red-200 rounded font-bold px-2 py-1 text-xs hover:bg-red-200"
                                >
                                  ✕
                                </button>
                              </div>
                            ) : (
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() =>
                                    setPersonalMessageStudentId(student._id)
                                  }
                                  className="text-gray-500 hover:text-blue-600 bg-gray-50 border border-gray-200 hover:border-blue-300 hover:bg-blue-50 p-2 rounded-lg transition shadow-sm"
                                  title="Message"
                                >
                                  💬
                                </button>

                                <Dialog.Root
                                  open={reportStudentId === student._id}
                                  onOpenChange={(open) =>
                                    setReportStudentId(
                                      open ? student._id : null,
                                    )
                                  }
                                >
                                  <Dialog.Trigger asChild>
                                    <button
                                      className="p-2 rounded-lg transition shadow-sm border text-gray-500 hover:text-green-600 bg-gray-50 border-gray-200 hover:border-green-300 hover:bg-green-50"
                                      title="View Report Card"
                                    >
                                      📄
                                    </button>
                                  </Dialog.Trigger>
                                  <Dialog.Portal>
                                    <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" />
                                    <Dialog.Content className="fixed inset-4 md:inset-10 bg-white rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col">
                                      <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
                                        <Dialog.Title className="text-lg font-bold text-gray-800">
                                          Report Card: {student.fullName} ({selectedSession})
                                        </Dialog.Title>
                                        <Dialog.Close asChild>
                                          <button className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm transition">
                                            ✕ Close
                                          </button>
                                        </Dialog.Close>
                                      </div>
                                      <div className="flex-1 overflow-y-auto p-4">
                                        <ReportCardPage
                                          studentId={student._id}
                                          academicYear={selectedSession}
                                          onUploadSuccess={(err, url, type) =>
                                            applyUploadedUrl(student._id, url, type)
                                          }
                                        />
                                      </div>
                                    </Dialog.Content>
                                  </Dialog.Portal>
                                </Dialog.Root>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="text-center py-20 text-gray-400 font-medium"
                      >
                        <div className="text-4xl mb-3">📭</div>
                        No students found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="md:hidden flex flex-col gap-3">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((student) => {
                  const hasReportCard = !!student.reportCardUrl;
                  const hasClassTest = !!student.reportClassTestUrl;
                  const hasNtse = !!student.reportNTSEUrl;
                  const hasPt = !!student.reportPTUrl;
                  const hasAnyDoc =
                    hasReportCard || hasClassTest || hasNtse || hasPt;
                  const currentStatus = sendStatuses[student._id];
                  const isSelected = selectedStudentIds.includes(student._id);

                  return (
                    <div
                      key={student._id}
                      className={`bg-white rounded-xl shadow-sm border p-4 transition-colors ${
                        isSelected
                          ? "border-violet-400 bg-violet-50/20"
                          : "border-gray-200"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) =>
                              handleCheckboxChange(
                                student._id,
                                e.target.checked,
                              )
                            }
                            className="mt-1 w-5 h-5 cursor-pointer rounded border-gray-300 text-violet-600 focus:ring-violet-500"
                          />
                          <div>
                            <Link
                              to={`/students/${student._id}`}
                              className="font-bold text-gray-900 text-[16px] leading-tight block"
                            >
                              {student.fullName}
                            </Link>
                            <p className="text-xs text-gray-500 font-mono mt-0.5">
                              ID: {student.studentId} • Roll:{" "}
                              {student.rollNumber || "-"}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gray-50 border border-gray-100 rounded-lg p-2.5 mb-3 flex items-center justify-between">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                            Docs Attached
                          </span>
                          {hasAnyDoc ? (
                            <div className="flex gap-1">
                              {hasReportCard && (
                                <span className="bg-violet-100 text-violet-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-violet-200">
                                  RC
                                </span>
                              )}
                              {hasClassTest && (
                                <span className="bg-blue-100 text-blue-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-blue-200">
                                  CT
                                </span>
                              )}
                              {hasNtse && (
                                <span className="bg-purple-100 text-purple-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-purple-200">
                                  NTSE
                                </span>
                              )}
                              {hasPt && (
                                <span className="bg-teal-100 text-teal-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-teal-200">
                                  PT
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-gray-400 italic">
                              None
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="text-[9px] text-gray-400 block mb-0.5">
                            Last Updated
                          </span>
                          <span className="text-[11px] font-medium text-gray-600">
                            {formatDate(student.updatedAt)}
                          </span>
                        </div>
                      </div>

                      {currentStatus && currentStatus !== "Idle" && (
                        <div className="mb-3">
                          <span
                            className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                              currentStatus.includes("Sent")
                                ? "bg-green-50 text-green-700"
                                : currentStatus.includes("Failed")
                                  ? "bg-red-50 text-red-700"
                                  : "bg-yellow-50 text-yellow-700"
                            }`}
                          >
                            Status: {currentStatus}
                          </span>
                        </div>
                      )}

                      <div className="flex gap-2 pt-2 border-t border-gray-100">
                        <button
                          onClick={() =>
                            setPersonalMessageStudentId(student._id)
                          }
                          className="flex-1 flex justify-center items-center gap-1 text-blue-600 bg-blue-50 hover:bg-blue-100 py-2 rounded-lg text-sm font-bold transition"
                        >
                          💬 Msg
                        </button>

                        <Dialog.Root
                          open={reportStudentId === student._id}
                          onOpenChange={(open) =>
                            setReportStudentId(open ? student._id : null)
                          }
                        >
                          <Dialog.Trigger asChild>
                            <button
                              className="flex-1 flex justify-center items-center gap-1 py-2 rounded-lg text-sm font-bold transition text-green-600 bg-green-50 hover:bg-green-100"
                            >
                              📄 Report
                            </button>
                          </Dialog.Trigger>
                          <Dialog.Portal>
                            <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" />
                            <Dialog.Content className="fixed inset-2 bg-white rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col">
                              <div className="p-3 bg-gray-50 border-b flex justify-between items-center">
                                <Dialog.Title className="text-sm font-bold text-gray-800 truncate pr-2">
                                  Report: {student.fullName} ({selectedSession})
                                </Dialog.Title>
                                <Dialog.Close asChild>
                                  <button className="bg-gray-200 text-gray-800 px-3 py-1.5 rounded-lg text-xs font-bold">
                                    ✕ Close
                                  </button>
                                </Dialog.Close>
                              </div>
                              <div className="flex-1 overflow-y-auto p-2">
                                <ReportCardPage
                                  studentId={student._id}
                                  academicYear={selectedSession}
                                  onUploadSuccess={(err, url, type) =>
                                    applyUploadedUrl(student._id, url, type)
                                  }
                                />
                              </div>
                            </Dialog.Content>
                          </Dialog.Portal>
                        </Dialog.Root>
                      </div>

                      {personalMessageStudentId === student._id && (
                        <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-lg flex flex-col gap-2">
                          <div className="w-full bg-white border border-blue-200 rounded-lg overflow-hidden text-left">
                            <ReactQuill
                              theme="snow"
                              value={personalMessageContent}
                              onChange={setPersonalMessageContent}
                              modules={quillModules}
                              formats={quillFormats}
                              placeholder="Write personal message..."
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => {
                                setPersonalMessageStudentId(null);
                                setPersonalMessageContent("");
                              }}
                              className="px-3 py-1.5 text-xs font-bold text-gray-500 bg-white border border-gray-200 rounded"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => sendPersonalMsg(student)}
                              disabled={
                                isQuillEmpty(personalMessageContent) ||
                                !whatsappReady ||
                                sendingPersonalId === student._id
                              }
                              className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 rounded disabled:opacity-50 flex items-center gap-2"
                            >
                              {sendingPersonalId === student._id && (
                                <span className="inline-block w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                              )}
                              {sendingPersonalId === student._id ? "Sending..." : "Send Message"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-16 text-gray-400 font-medium bg-white rounded-xl border border-gray-200">
                  <div className="text-4xl mb-3">📭</div>
                  No students found for this class.
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="bg-white p-8 md:p-12 rounded-xl shadow-sm border border-gray-100 text-center flex flex-col items-center justify-center py-16 md:py-20">
            <span className="text-5xl md:text-6xl text-gray-300">🎓</span>
            <h2 className="text-lg md:text-xl font-bold text-gray-700 mt-4">
              Select a Class
            </h2>
            <p className="text-sm text-gray-500 mt-1 max-w-sm">
              Please select a class from the top dropdown to view students,
              check document status, and manage WhatsApp reporting.
            </p>
          </div>
        )}
      </div>

      {(() => {
        const dependentSections = sectionsForNewGrade;

        return (
          <Dialog.Root
            open={isUpdateModalOpen}
            onOpenChange={setIsUpdateModalOpen}
          >
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" />
              <Dialog.Content className="fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] bg-white rounded-2xl shadow-2xl p-6 w-[90vw] max-w-md z-[60]">
                <Dialog.Title className="text-xl font-bold text-gray-800 mb-2">
                  Promote / Update Class
                </Dialog.Title>
                <p className="text-sm text-gray-500 mb-5">
                  You are updating the class for{" "}
                  <strong className="text-violet-600">
                    {selectedStudentIds.length}
                  </strong>{" "}
                  selected students.
                </p>

                <div className="flex flex-col gap-4 mb-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">
                      New Class / Grade <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={newGrade}
                      onChange={(e) => {
                        setNewGrade(e.target.value);
                        setNewSection("");
                      }}
                      className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 bg-white cursor-pointer"
                    >
                      <option value="" disabled>
                        -- Select New Class --
                      </option>
                      {availableGrades.map((grade) => (
                        <option key={grade} value={grade}>
                          {grade}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">
                      New Section{" "}
                      <span className="text-gray-400 font-normal">
                        (Optional)
                      </span>
                    </label>
                    <select
                      value={newSection}
                      onChange={(e) => setNewSection(e.target.value)}
                      disabled={!newGrade}
                      className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 bg-white cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {!newGrade
                          ? "Select a class first..."
                          : dependentSections.length === 0
                            ? "No sections for this class yet"
                            : "-- Select Section --"}
                      </option>
                      {dependentSections.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setIsUpdateModalOpen(false)}
                    className="px-4 py-2 text-sm font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submitBulkClassUpdate}
                    className="px-4 py-2 text-sm font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-lg transition flex items-center gap-2"
                  >
                    Update Students
                  </button>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        );
      })()}
    </div>
  );
};

export default StudentListPage;