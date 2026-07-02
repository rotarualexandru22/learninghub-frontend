import React, { useState, useEffect } from "react";
import { Shield, Plus, Trash2, Award, BookOpen, Users, CheckCircle2, AlertTriangle, X } from "lucide-react";
import axios from "axios";
import { API_BASE_URL } from "../../../apiUrl";
import { useAuth } from "@/context/AuthContext"; 

export default function AdminPanel() {
  const { user: loggedInUser, refreshUserData } = useAuth(); 
  
  const [courses, setCourses] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [description, setDescription] = useState("");
  const [instructor, setInstructor] = useState("");
  const [thumbnail, setThumbnail] = useState("https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=800");
  
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedBadge, setSelectedBadge] = useState("Knowledge Seeker");

  // DYNAMIC TOAST NOTIFICATIONS 
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  // CUSTOM MODAL FOR DELETING COURSES
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, courseId: null, courseTitle: "" });

  // CUSTOM MODAL FOR REMOVING BADGES
  const [revokeModal, setRevokeModal] = useState({ isOpen: false, userId: null, userName: "", badgeName: "" });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 4000);
  };

  // DYNAMIC GLOBAL FETCH 
  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const token = localStorage.getItem("auth-token") || localStorage.getItem("learninghub_token") || "";
        const headers = { "Authorization": `Bearer ${token}`, "auth-token": token };

        // 1. Fetch all catalog courses
        const coursesResponse = await axios.get(`${API_BASE_URL}/api/courses/all`, { headers });
        setCourses(coursesResponse.data);

        // 2. Fetch all system users so the Admin can actually manage them
        try {
          const usersResponse = await axios.get(`${API_BASE_URL}/api/user/all`, { headers });
          setUsers(usersResponse.data);
        } catch {
          // No unused variable warning; fallback triggered safely if endpoint is unmapped
          if (loggedInUser) {
            const mainUser = {
              _id: loggedInUser._id || loggedInUser.id,
              name: `${loggedInUser.firstName} ${loggedInUser.lastName}`,
              email: loggedInUser.email,
              badges: loggedInUser.badges || []
            };
            setUsers([mainUser]);
          }
        }
        
      } catch (error) {
        console.error("Failed to sync Admin Ledger from DB:", error);
        showToast("// ERROR: LIVE_COURSES_FETCH_FAILED", "error");
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, [loggedInUser]);

  // Injecting real courses in MongoDB
  const handleAddCourse = async (e) => {
    e.preventDefault();
    if (!title || !category || !instructor || !description) {
      showToast("// ERROR: REQUIRED_FIELDS_MISSING", "error");
      return;
    }

    try {
      const token = localStorage.getItem("auth-token") || localStorage.getItem("learninghub_token") || "";
      const headers = { "Authorization": `Bearer ${token}`, "auth-token": token };

      const response = await axios.post(
        `${API_BASE_URL}/api/courses/add`, 
        { title, description, thumbnail, instructor, category, level },
        { headers }
      );

      if (response.data && response.data.course) {
        // Enforce state synchronization UI changes first
        setCourses([...courses, response.data.course]);
        
        // Dispatch success toast notifications prior to resetting state memory nodes
        showToast(`Successfully injected course: "${title}"`, "success");
        
        // Reset element parameters values
        setTitle("");
        setCategory("");
        setDescription("");
        setInstructor("");
      }
    } catch (error) {
      console.error("Database transaction failed:", error.message || error);
      showToast("// ERROR: TRANSACTION_FORBIDDEN_OR_INVALID", "error");
    }
  };

  // Course deletion modal trigger
  const triggerDeleteVerification = (id, title) => {
    setDeleteModal({ isOpen: true, courseId: id, courseTitle: title });
  };

  // Confirm and execute course deletion pipeline
  const handleConfirmDelete = async () => {
    const { courseId, courseTitle } = deleteModal;
    if (!courseId) return;

    try {
      const token = localStorage.getItem("auth-token") || localStorage.getItem("learninghub_token") || "";
      const headers = { "Authorization": `Bearer ${token}`, "auth-token": token };

      await axios.delete(`${API_BASE_URL}/api/courses/${courseId}`, { headers });

      setCourses(courses.filter(c => c._id !== courseId));
      showToast(`Record permanently purged: "${courseTitle}"`, "warning");
    } catch (err) {
      console.error("Failed to delete course:", err.message || err);
      showToast("// ERROR: DB_PURGE_FAILED", "error");
    } finally {
      setDeleteModal({ isOpen: false, courseId: null, courseTitle: "" });
    }
  };

  // Persistent badge assignment transaction
  const handleGrantBadge = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;

    // Sanitize user identification parameter to prevent malformed hex errors
    let cleanUserId = selectedUser;
    if (selectedUser.includes("_") || selectedUser.length < 24) {
      console.warn("Invalid user identification string detected. Aborting transaction.");
      showToast("// ERROR: INVALID_USER_REFERENCE", "error");
      return; 
    }

    try {
      const token = localStorage.getItem("auth-token") || localStorage.getItem("learninghub_token") || "";
      const headers = { "Authorization": `Bearer ${token}`, "auth-token": token };

      const response = await axios.patch(
        `${API_BASE_URL}/api/user/${cleanUserId}/grant-badge`, 
        { badgeName: selectedBadge },
        { headers }
      );

      if (response.data) {
        // Map local state utilizing the identical sanitized identifier reference
        setUsers(users.map(u => {
          if (u._id === cleanUserId) {
            return { ...u, badges: response.data.badges };
          }
          return u;
        }));

        if (refreshUserData) {
          await refreshUserData();
        }

        showToast(`// SUCCESS: ACHIEVEMENT_MUTATED_IN_DATABASE`, "success");
      }
    } catch (err) {
      console.error("Failed to grant badge:", err.message || err);
      showToast("// ERROR: BADGE_GRANT_TRANSACTION_REJECTED", "error");
    }
  };

  // Trigger custom badge revocation modal confirmation
  const triggerRevokeVerification = (userId, userName, badgeName) => {
    setRevokeModal({ isOpen: true, userId, userName, badgeName });
  };

  // Execute continuous state badge revocation from confirmation overlay context
  const handleConfirmRevoke = async () => {
    const { userId, badgeName } = revokeModal;
    if (!userId || !badgeName) return;

    try {
      const token = localStorage.getItem("auth-token") || localStorage.getItem("learninghub_token") || "";
      const headers = { "Authorization": `Bearer ${token}`, "auth-token": token };

      const response = await axios.patch(
        `${API_BASE_URL}/api/user/${userId}/revoke-badge`, 
        { badgeName },
        { headers }
      );

      if (response.data) {
        // Map local state changes based on database record return parameters
        setUsers(users.map(u => {
          if (u._id === userId) {
            return { ...u, badges: response.data.badges };
          }
          return u;
        }));

        if (refreshUserData) {
          await refreshUserData();
        }

        showToast(`Successfully revoked badge: ${badgeName}`, "warning");
      }
    } catch (err) {
      console.error("Failed to revoke badge:", err.message || err);
      showToast("// ERROR: BADGE_REVOKE_TRANSACTION_REJECTED", "error");
    } finally {
      setRevokeModal({ isOpen: false, userId: null, userName: "", badgeName: "" });
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center font-mono text-xs text-muted-foreground">// ACCESSING SECURE DATA LAYER...</div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-mono p-6 max-w-7xl mx-auto space-y-8 pt-32">
      
      {/* TOAST NOTIFICATIONS */}
      {toast.show && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl border font-mono text-xs shadow-2xl transition-all duration-300 transform translate-y-0 animate-in slide-in-from-bottom-5 ${
          toast.type === "success" ? "bg-emerald-950/90 border-emerald-500/30 text-emerald-400" :
          toast.type === "warning" ? "bg-amber-950/90 border-amber-500/30 text-amber-400" :
          "bg-red-950/90 border-red-500/30 text-red-400"
        }`}>
          {toast.type === "success" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          {toast.type === "warning" && <AlertTriangle className="w-4 h-4 shrink-0" />}
          {toast.type === "error" && <X className="w-4 h-4 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Custom modal for delete course*/}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-950 border border-red-500/20 rounded-2xl p-6 max-w-md w-full space-y-6 shadow-[0_0_50px_rgba(239,68,68,0.05)] animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-red-400 border-b border-border/40 pb-3">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-black uppercase tracking-wider">// PURGE_VERIFICATION_REQUIRED</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Are you absolutely sure you want to delete this course node from the database? This transaction will permanently erase:
              <span className="block text-foreground font-bold mt-2 bg-zinc-900 p-2.5 rounded-xl border border-border/40 text-[11px] truncate">
                "{deleteModal.courseTitle}"
              </span>
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <button type="button" onClick={() => setDeleteModal({ isOpen: false, courseId: null, courseTitle: "" })} className="w-full py-3 rounded-xl border border-border text-muted-foreground font-bold text-xs hover:bg-zinc-900 transition-colors font-mono cursor-pointer">NO, ABORT</button>
              <button type="button" onClick={handleConfirmDelete} className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-black py-3 rounded-xl text-xs font-mono tracking-wide cursor-pointer">YES, PURGE NODE</button>
            </div>
          </div>
        </div>
      )}

      {/* Custom modal for badge removal*/}
      {revokeModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-950 border border-amber-500/20 rounded-2xl p-6 max-w-md w-full space-y-6 shadow-[0_0_50px_rgba(245,158,11,0.05)] animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-amber-400 border-b border-border/40 pb-3">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-black uppercase tracking-wider">// REVOKE_CREDENTIAL_MATRIX</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              You are about to strip an official credential node from <span className="text-foreground font-bold">{revokeModal.userName}</span>. Confirm detachment of badge signature:
              <span className="block text-amber-400 font-bold mt-2 bg-zinc-900 p-2.5 rounded-xl border border-amber-500/20 text-[11px]">
                🎖️ {revokeModal.badgeName}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <button type="button" onClick={() => setRevokeModal({ isOpen: false, userId: null, userName: "", badgeName: "" })} className="w-full py-3 rounded-xl border border-border text-muted-foreground font-bold text-xs hover:bg-zinc-900 transition-colors font-mono cursor-pointer">CANCEL</button>
              <button type="button" onClick={handleConfirmRevoke} className="w-full bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-black py-3 rounded-xl text-xs font-mono tracking-wide cursor-pointer">CONFIRM STRIP</button>
            </div>
          </div>
        </div>
      )}
      
      {/* HEADER BANNER */}
      <div className="border border-border p-6 rounded-2xl bg-card/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-transparent pointer-events-none" />
        <div className="flex items-center gap-4">
          <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20 text-red-400">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight text-red-400">// DYNAMIC_ADMIN_CONSOLE</h1>
            <p className="text-xs text-muted-foreground">Connected to Live MongoDB Cluster Instance</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* LEFT SIDE: COURSE MANAGEMENT */}
        <div className="space-y-6">
          <div className="border border-border p-6 rounded-2xl bg-card/50 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-red-400" /> Deploy Live Course Node
            </h2>
            <form onSubmit={handleAddCourse} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input type="text" placeholder="Course title" value={title} onChange={(e) => setTitle(e.target.value)} className="bg-background border border-border rounded-xl p-3 text-xs focus:border-red-500/40 outline-none w-full" required />
                <input type="text" placeholder="Instructor name" value={instructor} onChange={(e) => setInstructor(e.target.value)} className="bg-background border border-border rounded-xl p-3 text-xs focus:border-red-500/40 outline-none w-full" required />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input type="text" placeholder="Category (ex: Development)" value={category} onChange={(e) => setCategory(e.target.value)} className="bg-background border border-border rounded-xl p-3 text-xs focus:border-red-500/40 outline-none w-full" required />
                <input type="text" placeholder="Thumbnail Image URL" value={thumbnail} onChange={(e) => setThumbnail(e.target.value)} className="bg-background border border-border rounded-xl p-3 text-xs focus:border-red-500/40 outline-none w-full" />
              </div>
              <textarea placeholder="Course description" value={description} onChange={(e) => setDescription(e.target.value)} className="bg-background border border-border rounded-xl p-3 text-xs focus:border-red-500/40 outline-none w-full h-20 resize-none" required />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <select value={level} onChange={(e) => setLevel(e.target.value)} className="bg-background border border-border rounded-xl p-3 text-xs focus:border-red-500/40 outline-none text-muted-foreground w-full">
                  <option value="Beginner">Beginner level</option>
                  <option value="Intermediate">Intermediate level</option>
                  <option value="Advanced">Advanced level</option>
                </select>
                <button type="submit" className="bg-red-500/20 text-red-400 border border-red-500/30 font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-red-500/30 cursor-pointer">
                  <Plus className="w-4 h-4 stroke-[3]" /> Inject course node
                </button>
              </div>
            </form>
          </div>

          <div className="border border-border p-6 rounded-2xl bg-card/50 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">// CLUSTER_COURSES_LEDGER ({courses.length})</h2>
            <div className="divide-y divide-border/60">
              {courses.map(course => (
                <div key={course._id} className="py-3.5 flex justify-between items-center group">
                  <div>
                    <h3 className="text-xs font-bold text-foreground group-hover:text-red-400 transition-colors">{course.title}</h3>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{course.category} • <span className="text-red-400/70">{course.level}</span></p>
                  </div>
                  <button onClick={() => triggerDeleteVerification(course._id, course.title)} className="p-2 bg-red-500/5 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT SIDE: GAMIFICATION & USERS */}
        <div className="space-y-6">
          <div className="border border-border p-6 rounded-2xl bg-card/50 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Award className="w-4 h-4 text-red-400" /> Live Badge Allocation
            </h2>
            <form onSubmit={handleGrantBadge} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-muted-foreground">Target Student Node</label>
                <select value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)} className="w-full bg-background border border-border rounded-xl p-3 text-xs text-muted-foreground" required>
                  <option value="">-- Select student from DB --</option>
                  {users.map(u => (
                    <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-muted-foreground">Select Achievement</label>
                <select value={selectedBadge} onChange={(e) => setSelectedBadge(e.target.value)} className="w-full bg-background border border-border rounded-xl p-3 text-xs text-muted-foreground">
                  <option value="Knowledge Seeker">Knowledge Seeker (5 Courses)</option>
                  <option value="Elite Champion">Elite Champion (10 Courses)</option>
                </select>
              </div>
              <button type="submit" className="w-full bg-zinc-900 border border-red-500/20 hover:border-red-500/40 text-red-400 font-bold text-xs py-3 rounded-xl cursor-pointer">
                Commit badge allocation
              </button>
            </form>
          </div>

          <div className="border border-border p-6 rounded-2xl bg-card/50 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Users className="w-4 h-4 text-red-400" /> Database Identity Directory
            </h2>
            <div className="space-y-4">
              {users.map(u => (
                <div key={u._id} className="text-xs p-4 bg-background border border-border/80 rounded-xl space-y-2.5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="font-bold text-foreground text-sm tracking-tight">{u.name}</div>
                    <div className="text-muted-foreground text-[11px] font-mono">{u.email}</div>
                  </div>
                  
                  <div className="flex flex-wrap gap-2 pt-1 border-t border-border/40 mt-2">
                    {u.badges?.length === 0 ? (
                      <span className="text-[10px] text-zinc-600 font-mono italic">// NO_BADGES_LOGGED_IN_MATRIX</span>
                    ) : (
                      u.badges?.map(b => (
                        <span 
                          key={b} 
                          className="inline-flex items-center gap-2 bg-red-500/5 hover:bg-red-500/10 text-red-400 border border-red-500/20 text-xs px-3 py-1.5 rounded-xl font-bold font-mono transition-all duration-200 group"
                        >
                          <span>🎖️ {b}</span>
                          {/* Delete button for badges*/}
                          <button 
                            type="button"
                            onClick={() => triggerRevokeVerification(u._id, u.name, b)}
                            className="w-5 h-5 flex items-center justify-center rounded-md bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-zinc-950 ml-1 transition-all duration-200 cursor-pointer text-xs font-black font-sans shadow-sm"
                            title="Revoke Badge Node"
                          >
                            ×
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}