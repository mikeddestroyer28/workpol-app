import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, isConfigured } from "../lib/supabase";
import { dbToJob } from "../lib/mappers";
import { DARK, LIGHT, BLUE } from "../theme/colors";
import { JOBS as DEMO_JOBS } from "../data/jobs";

const PREFS_KEY = "workpol:prefs:v2";
const JOBS_KEY = "workpol:jobs:v2";
const Ctx = createContext(null);
const msg = (e) => (e && e.message) || String(e || "Something went wrong");

export function AppProvider({ children }) {
  const system = useColorScheme();
  const [hydrated, setHydrated] = useState(false);
  const [themeMode, setThemeMode] = useState("dark");

  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [agency, setAgency] = useState(null);

  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobsError, setJobsError] = useState(null);

  const [savedIds, setSavedIds] = useState([]);
  const [applications, setApplications] = useState([]);
  const [swipes, setSwipes] = useState({}); // { jobId: "like" | "pass" | "save" | "apply" }
  const [alerts, setAlerts] = useState([]);

  const uid = session?.user?.id || null;

  // ---------- local prefs + cached jobs (instant start, works offline) ----------
  useEffect(() => {
    (async () => {
      try {
        const p = await AsyncStorage.getItem(PREFS_KEY);
        if (p) setThemeMode(JSON.parse(p).themeMode || "dark");
        const c = await AsyncStorage.getItem(JOBS_KEY);
        if (c && isConfigured) setJobs(JSON.parse(c));
      } catch (e) {}
      setHydrated(true);
    })();
  }, []);
  useEffect(() => {
    if (hydrated) AsyncStorage.setItem(PREFS_KEY, JSON.stringify({ themeMode })).catch(() => {});
  }, [hydrated, themeMode]);

  // ---------- jobs ----------
  const refreshJobs = useCallback(async () => {
    if (!isConfigured) { setJobs(DEMO_JOBS); return; }
    setJobsLoading(true);
    const { data, error } = await supabase
      .from("jobs").select("*, agencies(name, verified)").eq("status", "active")
      .order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(300);
    setJobsLoading(false);
    if (error) { setJobsError(msg(error)); return; }
    setJobsError(null);
    const list = data.map(dbToJob);
    setJobs(list);
    AsyncStorage.setItem(JOBS_KEY, JSON.stringify(list)).catch(() => {});
  }, []);
  useEffect(() => { refreshJobs(); }, [refreshJobs]);

  // ---------- auth session ----------
  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const loadUserData = useCallback(async (id) => {
    const [p, s, a, w, al] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
      supabase.from("saved_jobs").select("job_id").eq("worker_id", id),
      supabase.from("applications").select("id, job_id, status, created_at, jobs(id, title, city, agencies(name))").eq("worker_id", id).order("created_at", { ascending: false }),
      supabase.from("swipes").select("job_id, action").eq("worker_id", id),
      supabase.from("alerts").select("*").eq("worker_id", id).order("created_at", { ascending: false }),
    ]);
    setProfile(p.data || null);
    setSavedIds((s.data || []).map((r) => r.job_id));
    setApplications(a.data || []);
    setSwipes(Object.fromEntries((w.data || []).map((r) => [r.job_id, r.action])));
    setAlerts(al.data || []);
    if (p.data?.role === "agency") {
      const ag = await supabase.from("agencies").select("*").eq("owner_id", id).maybeSingle();
      setAgency(ag.data || null);
    } else setAgency(null);
  }, []);

  useEffect(() => {
    if (!isConfigured) return;
    if (uid) loadUserData(uid);
    else { setProfile(null); setAgency(null); setSavedIds([]); setApplications([]); setSwipes({}); setAlerts([]); }
  }, [uid, loadUserData]);

  const signUp = useCallback(async ({ email, password, role, fullName, phone, ageGroup, agencyName }) => {
    if (!isConfigured) return { error: "Backend not connected yet (see SETUP.md)." };
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(), password,
      options: { data: { role, full_name: fullName, phone, age_group: ageGroup || "", agency_name: agencyName || "" } },
    });
    if (error) return { error: msg(error) };
    return { needsConfirm: !data.session };
  }, []);
  const signIn = useCallback(async (email, password) => {
    if (!isConfigured) return { error: "Backend not connected yet (see SETUP.md)." };
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? { error: msg(error) } : { ok: true };
  }, []);
  const signOut = useCallback(async () => { if (isConfigured) await supabase.auth.signOut(); }, []);
  const deleteAccount = useCallback(async () => {
    const { error } = await supabase.rpc("delete_my_account");
    if (error) return { error: msg(error) };
    await supabase.auth.signOut();
    return { ok: true };
  }, []);
  const updateProfile = useCallback(async (patch) => {
    if (!uid) return { error: "Sign in first" };
    const { data, error } = await supabase.from("profiles").update(patch).eq("id", uid).select().maybeSingle();
    if (error) return { error: msg(error) };
    setProfile(data);
    return { ok: true };
  }, [uid]);

  // ---------- worker actions ----------
  const saveJob = useCallback(async (jobId) => {
    if (!uid) return;
    setSavedIds((p) => (p.includes(jobId) ? p : [...p, jobId]));
    await supabase.from("saved_jobs").upsert({ worker_id: uid, job_id: jobId });
  }, [uid]);
  const toggleSaved = useCallback(async (jobId) => {
    if (!uid) return { error: "login" };
    if (savedIds.includes(jobId)) {
      setSavedIds((p) => p.filter((x) => x !== jobId));
      await supabase.from("saved_jobs").delete().eq("worker_id", uid).eq("job_id", jobId);
    } else await saveJob(jobId);
    return { ok: true };
  }, [uid, savedIds, saveJob]);

  const recordSwipe = useCallback(async (jobId, action) => {
    setSwipes((p) => ({ ...p, [jobId]: action }));
    if (uid) await supabase.from("swipes").upsert({ worker_id: uid, job_id: jobId, action }, { onConflict: "worker_id,job_id" });
  }, [uid]);
  const resetSwipes = useCallback(async () => {
    setSwipes({});
    if (uid) await supabase.from("swipes").delete().eq("worker_id", uid);
  }, [uid]);

  const applyToJob = useCallback(async (jobId, message) => {
    if (!isConfigured) return { error: "Backend not connected yet (see SETUP.md)." };
    if (!uid) return { error: "login" };
    if (profile?.role === "agency") return { error: "Agency accounts can't apply to jobs." };
    if (!profile?.full_name || !profile?.phone) return { error: "profile" };
    const { error } = await supabase.from("applications").insert({ job_id: jobId, worker_id: uid, message: message || null });
    if (error) return { error: error.code === "23505" ? "You already applied to this job." : msg(error) };
    await recordSwipe(jobId, "apply");
    await loadUserData(uid);
    return { ok: true };
  }, [uid, profile, recordSwipe, loadUserData]);

  const addAlert = useCallback(async (a) => {
    if (!uid) return { error: "login" };
    const { data, error } = await supabase.from("alerts").insert({ worker_id: uid, ...a }).select().single();
    if (error) return { error: msg(error) };
    setAlerts((p) => [data, ...p]);
    return { ok: true };
  }, [uid]);
  const removeAlert = useCallback(async (id) => {
    setAlerts((p) => p.filter((a) => a.id !== id));
    await supabase.from("alerts").delete().eq("id", id);
  }, []);

  // ---------- agency actions ----------
  const postJob = useCallback(async (f) => {
    if (!agency) return { error: "Only agency accounts can post jobs." };
    const { error } = await supabase.from("jobs").insert({ agency_id: agency.id, ...f });
    if (error) return { error: msg(error) };
    refreshJobs();
    return { ok: true };
  }, [agency, refreshJobs]);
  const fetchMyJobs = useCallback(async () => {
    if (!agency) return { data: [] };
    const { data, error } = await supabase.from("jobs").select("*, agencies(name, verified)").eq("agency_id", agency.id).order("created_at", { ascending: false });
    return error ? { error: msg(error), data: [] } : { data: data.map(dbToJob) };
  }, [agency]);
  const setJobStatus = useCallback(async (id, status) => {
    const { error } = await supabase.from("jobs").update({ status }).eq("id", id);
    refreshJobs();
    return error ? { error: msg(error) } : { ok: true };
  }, [refreshJobs]);
  const deleteJob = useCallback(async (id) => {
    const { error } = await supabase.from("jobs").delete().eq("id", id);
    refreshJobs();
    return error ? { error: msg(error) } : { ok: true };
  }, [refreshJobs]);
  const fetchApplicants = useCallback(async (jobId) => {
    const { data, error } = await supabase.from("applications")
      .select("*, profiles(full_name, phone, age_group, documents)").eq("job_id", jobId).order("created_at", { ascending: false });
    return error ? { error: msg(error), data: [] } : { data };
  }, []);
  const setApplicationStatus = useCallback(async (id, status) => {
    const { error } = await supabase.from("applications").update({ status }).eq("id", id);
    return error ? { error: msg(error) } : { ok: true };
  }, []);
  const countView = useCallback((jobId) => { if (isConfigured) supabase.rpc("increment_job_views", { p_job_id: jobId }).then(() => {}, () => {}); }, []);

  const resolvedMode = themeMode === "system" ? system || "dark" : themeMode;
  const colors = resolvedMode === "light" ? LIGHT : resolvedMode === "blue" ? BLUE : DARK;
  const appliedIds = useMemo(() => applications.map((a) => a.job_id), [applications]);

  const value = useMemo(() => ({
    isConfigured, hydrated, colors, themeMode, resolvedMode, setThemeMode,
    session, profile, agency, signUp, signIn, signOut, deleteAccount, updateProfile,
    allJobs: isConfigured ? jobs : DEMO_JOBS, jobsLoading, jobsError, refreshJobs,
    savedIds, toggleSaved, saveJob, applications, appliedIds, applyToJob,
    swipes, recordSwipe, resetSwipes, alerts, addAlert, removeAlert,
    postJob, fetchMyJobs, setJobStatus, deleteJob, fetchApplicants, setApplicationStatus, countView,
  }), [hydrated, colors, themeMode, resolvedMode, session, profile, agency, signUp, signIn, signOut, deleteAccount, updateProfile, jobs, jobsLoading, jobsError, refreshJobs,
    savedIds, toggleSaved, saveJob, applications, appliedIds, applyToJob, swipes, recordSwipe, resetSwipes, alerts, addAlert, removeAlert,
    postJob, fetchMyJobs, setJobStatus, deleteJob, fetchApplicants, setApplicationStatus, countView]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp must be used within AppProvider");
  return c;
}
