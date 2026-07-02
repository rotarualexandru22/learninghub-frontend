import React, { useState, useEffect } from "react";
import { API_BASE_URL } from "../../apiUrl";
import { useAuth } from "@/context/AuthContext";
import { BookOpen, Award, GraduationCap, Zap, Target } from "lucide-react";
import axios from "axios";

const StudentConsole = ({ onViewChange, setSelectedCourseId }) => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const completedCount = user?.completedCourses?.length || 0;

  // Cascade logic: 10 courses badge activates 5 courses badge
  const hasEliteChampion = user?.badges?.includes("Elite Champion") || completedCount >= 10;
  const hasKnowledgeSeeker = user?.badges?.includes("Knowledge Seeker") || completedCount >= 5 || hasEliteChampion;

  const academicBadges = [
    { 
      id: "first", 
      name: "First Steps", 
      desc: "Enrolled and initialized your first course", 
      icon: Zap, 
      unlocked: true 
    },
    { 
      id: "addict", 
      name: "Knowledge Seeker", 
      desc: "Successfully completed 5 premium courses", 
      icon: Target, 
      unlocked: hasKnowledgeSeeker 
    },
    { 
      id: "master", 
      name: "Elite Champion", 
      desc: "Successfully completed 10 courses", 
      icon: Award, 
      unlocked: hasEliteChampion 
    },
  ];

  useEffect(() => {
    const fetchHubCourses = async () => {
      try {
        const token = localStorage.getItem("learninghub_token") || "";
        const headers = { Authorization: `Bearer ${token}` };

        const response = await axios.get(`${API_BASE_URL}/api/courses/all`, { headers });
        
        // Keeping active courses in the student console
        const activeTracks = response.data.filter(course => 
          user?.enrolledCourses?.includes(course._id)
        );
        
        setCourses(activeTracks);
      } catch (error) {
        console.error("Error loading student hub catalog:", error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchHubCourses();
  }, [user?.enrolledCourses]); 

  const handleLaunchPlayer = (courseId) => {
    if (setSelectedCourseId) setSelectedCourseId(courseId);
    if (onViewChange) onViewChange("video-player");
  };

  return (
    <div className="min-h-screen bg-background pt-32 pb-16 px-4 md:px-12 transition-colors duration-500">
      <div className="max-w-7xl mx-auto space-y-12">
        
        {/* Panel Header */}
        <div className="bg-card border border-border p-8 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-2">
            <h1 className="text-3xl md:text-5xl font-black tracking-tighter text-foreground">
              Welcome back, {user?.firstName || "Student"}!
            </h1>
            <p className="text-muted-foreground font-medium text-sm">
              Academic Guard: <span className="text-primary font-bold uppercase tracking-widest text-[10px] bg-primary/10 px-2.5 py-1 rounded-full border border-primary/20">Verified Student Node</span>
            </p>
          </div>
          <div className="flex gap-4 font-mono">
            <div className="bg-muted px-6 py-4 rounded-xl text-center border border-border min-w-28">
              <p className="text-2xl font-black text-foreground">{courses.length}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mt-1">My Tracks</p>
            </div>
            <div className="bg-muted px-6 py-4 rounded-xl text-center border border-border min-w-28">
              <p className="text-2xl font-black text-primary">
                {academicBadges.filter(b => b.unlocked).length}
              </p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mt-1">Badges</p>
            </div>
          </div>
        </div>

        {/* Badges Module */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-muted-foreground">Unlocked Credentials Ledger</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {academicBadges.map((badge) => {
              const IconComponent = badge.icon;
              return (
                <div 
                  key={badge.id}
                  className={`p-6 rounded-2xl border flex items-center gap-4 transition-all duration-300 relative overflow-hidden ${
                    badge.unlocked 
                      ? "bg-card border-primary/20 shadow-md shadow-primary/[0.02]" 
                      : "bg-muted/40 border-border opacity-30 select-none grayscale"
                  }`}
                >
                  {badge.unlocked && (
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/[0.04] to-transparent pointer-events-none animate-pulse" />
                  )}

                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-inner transition-colors duration-500 ${
                    badge.unlocked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}>
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground tracking-tight">{badge.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{badge.desc}</p>
                    <span className={`text-[9px] font-mono font-black uppercase tracking-widest block mt-2 transition-colors ${badge.unlocked ? "text-primary" : "text-muted-foreground"}`}>
                      {badge.unlocked ? "// ACTIVE_MATRIX" : "// LOCKED_NODE"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Courses Grid */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-muted-foreground">Your Enrolled Academic Tracks</h2>
          </div>

          {loading ? (
            <div className="text-center py-12 font-mono text-muted-foreground">Streaming network ledger...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {courses.map((course) => (
                <div 
                  key={course._id}
                  className="bg-card border border-border rounded-xl overflow-hidden flex flex-col group hover:border-primary/30 transition-all duration-300 shadow-sm"
                >
                  <div className="relative aspect-video overflow-hidden bg-muted">
                    <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500" />
                    <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md bg-background/90 backdrop-blur-sm text-[9px] font-mono font-black uppercase tracking-widest border border-border">
                      {course.category}
                    </div>
                  </div>

                  <div className="p-6 flex flex-col grow space-y-4">
                    <div className="space-y-1.5 grow">
                      <h3 className="font-bold text-lg text-foreground tracking-tight leading-snug line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {course.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-border flex items-center justify-between">
                      <span className="text-[10px] font-mono font-black uppercase tracking-widest text-muted-foreground bg-muted px-2 py-0.5 rounded">
                        {course.level}
                      </span>
                      <button 
                        onClick={() => handleLaunchPlayer(course._id)}
                        className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-mono font-black uppercase tracking-widest text-[9px] rounded-lg hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                      >
                        Launch Stream
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              
              {courses.length === 0 && (
                <div className="col-span-full text-center py-16 font-mono text-xs text-muted-foreground border border-dashed border-border rounded-2xl bg-card/10">
                  // SYSTEM_INFO: NO_ACTIVE_COURSES_IN_YOUR_LEDGER.
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default StudentConsole;