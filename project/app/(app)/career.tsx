import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Linking, Modal, TextInput } from 'react-native';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, StatCard } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { Briefcase, MapPin, Clock, TrendingUp, Users, Target, FileText, X, Plus, Award, Building2 } from 'lucide-react-native';
import type { Job, AlumniStory, CvProfile, Course } from '@/lib/supabase';

type Tab = 'jobs' | 'cv' | 'skills' | 'alumni' | 'heatmap';

export default function CareerScreen() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('jobs');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [alumni, setAlumni] = useState<AlumniStory[]>([]);
  const [cv, setCv] = useState<CvProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showCvModal, setShowCvModal] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const [jobsRes, alumniRes] = await Promise.all([
        supabase.from('jobs').select('*').order('deadline'),
        supabase.from('alumni_stories').select('*'),
      ]);
      if (jobsRes.data) setJobs(jobsRes.data as Job[]);
      if (alumniRes.data) setAlumni(alumniRes.data as AlumniStory[]);

      if (profile) {
        const cvRes = await supabase.from('cv_profiles').select('*').eq('student_id', profile.id).maybeSingle();
        if (cvRes.data) setCv(cvRes.data as CvProfile);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ParticleBackground><LoadingState label="Loading career hub..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        <FadeIn>
          <Text style={styles.pageTitle}>Career IQ</Text>
          <Text style={styles.pageSubtitle}>From classroom to career — guided by AI</Text>
        </FadeIn>

        {/* Tab selector */}
        <FadeIn delay={100}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, marginBottom: Spacing.lg }}>
            {([
              { key: 'jobs', label: "Who's Hiring", icon: <Briefcase size={14} color={Colors.primary[400]} /> },
              { key: 'cv', label: 'CV Builder', icon: <FileText size={14} color={Colors.primary[400]} /> },
              { key: 'skills', label: 'Skill Gap', icon: <Target size={14} color={Colors.primary[400]} /> },
              { key: 'alumni', label: 'Alumni', icon: <Users size={14} color={Colors.primary[400]} /> },
              { key: 'heatmap', label: 'Salary Heat', icon: <TrendingUp size={14} color={Colors.primary[400]} /> },
            ] as const).map((t) => (
              <TouchableOpacity key={t.key} onPress={() => setTab(t.key)} style={[styles.tabChip, tab === t.key && styles.tabChipActive]}>
                {t.icon}
                <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </FadeIn>

        {tab === 'jobs' && <JobsTab jobs={jobs} />}
        {tab === 'cv' && <CvTab cv={cv} onEdit={() => setShowCvModal(true)} />}
        {tab === 'skills' && <SkillsTab cv={cv} jobs={jobs} />}
        {tab === 'alumni' && <AlumniTab alumni={alumni} />}
        {tab === 'heatmap' && <HeatmapTab jobs={jobs} />}
      </ScrollView>

      <CvEditModal visible={showCvModal} onClose={() => setShowCvModal(false)} cv={cv} onSave={load} />
    </ParticleBackground>
  );
}

function JobsTab({ jobs }: { jobs: Job[] }) {
  const [filter, setFilter] = useState<string>('all');
  const types = ['all', ...Array.from(new Set(jobs.map(j => j.type).filter(Boolean)))];
  const filtered = filter === 'all' ? jobs : jobs.filter(j => j.type === filter);

  return (
    <View style={{ gap: Spacing.lg }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm }}>
        {types.map(t => (
          <TouchableOpacity key={t} onPress={() => setFilter(t || 'all')} style={[styles.filterChip, filter === t && styles.filterChipActive]}>
            <Text style={[styles.filterText, filter === t && styles.filterTextActive]}>{t === 'all' ? 'All' : t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Live ticker */}
      <GlassCard style={styles.tickerCard} padding={Spacing.md}>
        <View style={styles.tickerRow}>
          <View style={styles.liveDot} />
          <Text style={styles.tickerText}>LIVE: {jobs.length} companies hiring this month</Text>
        </View>
      </GlassCard>

      {filtered.map((job, idx) => {
        const daysLeft = job.deadline ? Math.ceil((new Date(job.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;
        return (
          <FadeIn key={job.id} delay={idx * 50}>
            <GlassCard style={styles.jobCard} padding={Spacing.md}>
              <View style={styles.jobHeader}>
                <View style={styles.jobIcon}><Building2 color={Colors.primary[400]} size={18} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.jobCompany}>{job.company}</Text>
                  <Text style={styles.jobRole}>{job.role}</Text>
                </View>
                <Badge label={job.type || ''} color="secondary" size="sm" />
              </View>
              {job.description && <Text style={styles.jobDesc}>{job.description}</Text>}
              <View style={styles.jobMeta}>
                {job.location && <View style={styles.metaItem}><MapPin color={Colors.neutral[600]} size={12} /><Text style={styles.metaText}>{job.location}</Text></View>}
                {job.salary_range && <View style={styles.metaItem}><TrendingUp color={Colors.success[400]} size={12} /><Text style={[styles.metaText, { color: Colors.success[400] }]}>{job.salary_range}</Text></View>}
                {job.deadline && <View style={styles.metaItem}><Clock color={Colors.neutral[600]} size={12} /><Text style={styles.metaText}>{daysLeft > 0 ? `${daysLeft}d left` : 'Closed'}</Text></View>}
              </View>
              {job.requirements && <Text style={styles.jobReqs}>Requirements: {job.requirements}</Text>}
              {job.apply_link && daysLeft >= 0 && (
                <TouchableOpacity onPress={() => Linking.openURL(job.apply_link!)} style={styles.applyBtn}>
                  <Text style={styles.applyText}>Apply Now →</Text>
                </TouchableOpacity>
              )}
            </GlassCard>
          </FadeIn>
        );
      })}
    </View>
  );
}

function CvTab({ cv, onEdit }: { cv: CvProfile | null; onEdit: () => void }) {
  return (
    <View style={{ gap: Spacing.md }}>
      <GlassCard style={styles.cvHeader} gradient>
        <FileText color={Colors.primary[400]} size={24} />
        <Text style={styles.cvTitle}>CV Builder</Text>
        <Text style={styles.cvSubtitle}>Pulls your courses, skills, and projects automatically</Text>
        <NeonButton title={cv ? "Edit CV" : "Build Your CV"} onPress={onEdit} variant="primary" style={{ marginTop: Spacing.md }} />
      </GlassCard>

      {cv && (
        <>
          {cv.summary && (
            <GlassCard style={styles.cvSection} padding={Spacing.md}>
              <Text style={styles.cvSectionTitle}>Professional Summary</Text>
              <Text style={styles.cvSectionText}>{cv.summary}</Text>
            </GlassCard>
          )}
          {cv.skills && cv.skills.length > 0 && (
            <GlassCard style={styles.cvSection} padding={Spacing.md}>
              <Text style={styles.cvSectionTitle}>Skills</Text>
              <View style={styles.skillRow}>
                {cv.skills.map((s, i) => <Badge key={i} label={s} color="primary" size="sm" />)}
              </View>
            </GlassCard>
          )}
          {cv.projects && cv.projects.length > 0 && (
            <GlassCard style={styles.cvSection} padding={Spacing.md}>
              <Text style={styles.cvSectionTitle}>Projects</Text>
              {cv.projects.map((p: any, i: number) => (
                <View key={i} style={styles.projectItem}>
                  <Text style={styles.projectTitle}>{p.name || p.title}</Text>
                  {p.description && <Text style={styles.projectDesc}>{p.description}</Text>}
                </View>
              ))}
            </GlassCard>
          )}
        </>
      )}
    </View>
  );
}

function SkillsTab({ cv, jobs }: { cv: CvProfile | null; jobs: Job[] }) {
  const studentSkills = cv?.skills || [];
  const requiredSkills = ['Python', 'SQL', 'Communication', 'Teamwork', 'Problem Solving', 'Excel', 'Leadership', 'Data Analysis'];
  const gaps = requiredSkills.filter(s => !studentSkills.some(ss => ss.toLowerCase().includes(s.toLowerCase())));

  return (
    <View style={{ gap: Spacing.md }}>
      <GlassCard style={styles.skillGapCard} gradient>
        <Target color={Colors.warning[400]} size={24} />
        <Text style={styles.skillGapTitle}>Skill Gap Analyzer</Text>
        <Text style={styles.skillGapSubtitle}>Compare your skills to market demands</Text>
      </GlassCard>

      <View style={styles.statsGrid}>
        <StatCard label="Your Skills" value={studentSkills.length} icon={<Award color={Colors.success[400]} size={18} />} color="success" />
        <StatCard label="Gaps Found" value={gaps.length} icon={<Target color={Colors.warning[400]} size={18} />} color="warning" />
        <StatCard label="Jobs Match" value={jobs.length} icon={<Briefcase color={Colors.primary[400]} size={18} />} color="primary" />
      </View>

      <SectionHeader title="Skills You Have" />
      {studentSkills.length === 0 ? (
        <GlassCard style={styles.emptyBox}><Text style={styles.emptyText}>No skills added yet. Build your CV to add skills.</Text></GlassCard>
      ) : (
        <View style={styles.skillRow}>
          {studentSkills.map((s, i) => <Badge key={i} label={s} color="success" />)}
        </View>
      )}

      <SectionHeader title="Skills to Develop" />
      <View style={{ gap: Spacing.sm }}>
        {gaps.map((s, i) => (
          <GlassCard key={i} style={styles.gapRow} padding={Spacing.md}>
            <Target color={Colors.warning[400]} size={16} />
            <Text style={styles.gapText}>{s}</Text>
            <Badge label="Gap" color="warning" size="sm" />
          </GlassCard>
        ))}
      </View>
    </View>
  );
}

function AlumniTab({ alumni }: { alumni: AlumniStory[] }) {
  return (
    <View style={{ gap: Spacing.md }}>
      <SectionHeader title="Ask a Graduate" subtitle="Connect with KsTU alumni" />
      {alumni.map((a, idx) => (
        <FadeIn key={a.id} delay={idx * 50}>
          <GlassCard style={styles.alumniCard} padding={Spacing.md}>
            <View style={styles.alumniHeader}>
              <View style={styles.alumniAvatar}>
                <Users color={Colors.secondary[400]} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.alumniName}>{a.name}</Text>
                <Text style={styles.alumniRole}>{a.job_title} at {a.company}</Text>
                <Text style={styles.alumniProgramme}>{a.programme} • {a.graduation_year}</Text>
              </View>
            </View>
            {a.story && <Text style={styles.alumniStory}>{a.story}</Text>}
            {a.advice && (
              <View style={styles.adviceBox}>
                <Text style={styles.adviceLabel}>Advice: </Text>
                <Text style={styles.adviceText}>{a.advice}</Text>
              </View>
            )}
            {a.contact && (
              <TouchableOpacity onPress={() => Linking.openURL(`mailto:${a.contact}`)}>
                <Text style={styles.alumniContact}>Connect with {a.name.split(' ')[0]} →</Text>
              </TouchableOpacity>
            )}
          </GlassCard>
        </FadeIn>
      ))}
    </View>
  );
}

function HeatmapTab({ jobs }: { jobs: Job[] }) {
  // Group by location and calculate average salary
  const locationData: Record<string, { count: number; salaries: number[] }> = {};
  jobs.forEach(j => {
    if (!j.location) return;
    if (!locationData[j.location]) locationData[j.location] = { count: 0, salaries: [] };
    locationData[j.location].count++;
    // Parse salary (rough estimate)
    const match = j.salary_range?.match(/(\d[\d,]+)/g);
    if (match) {
      const avg = match.map(Number).reduce((a, b) => a + b, 0) / match.length;
      locationData[j.location].salaries.push(avg);
    }
  });

  const locations = Object.entries(locationData).map(([loc, data]) => ({
    location: loc,
    count: data.count,
    avgSalary: data.salaries.length > 0 ? data.salaries.reduce((a, b) => a + b, 0) / data.salaries.length : 0,
  })).sort((a, b) => b.count - a.count);

  const maxCount = Math.max(...locations.map(l => l.count), 1);

  return (
    <View style={{ gap: Spacing.md }}>
      <SectionHeader title="Salary & Demand Heatmap" subtitle="Job opportunities by location" />
      {locations.map((loc, i) => {
        const intensity = loc.count / maxCount;
        const bgColor = intensity > 0.66 ? Colors.error[400] + '40' : intensity > 0.33 ? Colors.warning[400] + '40' : Colors.success[400] + '40';
        const borderColor = intensity > 0.66 ? Colors.error[400] : intensity > 0.33 ? Colors.warning[400] : Colors.success[400];
        return (
          <GlassCard key={loc.location} style={[styles.heatRow, { backgroundColor: bgColor, borderColor } as any]} padding={Spacing.md}>
            <View style={styles.heatLeft}>
              <MapPin color={borderColor} size={18} />
              <View>
                <Text style={styles.heatLocation}>{loc.location}</Text>
                <Text style={styles.heatCount}>{loc.count} job{loc.count !== 1 ? 's' : ''}</Text>
              </View>
            </View>
            {loc.avgSalary > 0 && (
              <View style={styles.heatRight}>
                <Text style={styles.heatSalary}>~GHS {loc.avgSalary.toFixed(0)}/mo</Text>
                <Badge label={intensity > 0.66 ? 'Hot' : intensity > 0.33 ? 'Warm' : 'Cool'} color={intensity > 0.66 ? 'error' : intensity > 0.33 ? 'warning' : 'success'} size="sm" />
              </View>
            )}
          </GlassCard>
        );
      })}
    </View>
  );
}

function CvEditModal({ visible, onClose, cv, onSave }: { visible: boolean; onClose: () => void; cv: CvProfile | null; onSave: () => void }) {
  const { profile } = useAuth();
  const [summary, setSummary] = useState(cv?.summary || '');
  const [skills, setSkills] = useState((cv?.skills || []).join(', '));
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    const skillsArr = skills.split(',').map(s => s.trim()).filter(Boolean);
    await supabase.from('cv_profiles').upsert({
      student_id: profile.id,
      summary,
      skills: skillsArr,
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    onClose();
    onSave();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Edit CV</Text>
          <TouchableOpacity onPress={onClose}><X color={Colors.neutral[800]} size={24} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          <Text style={styles.inputLabel}>Professional Summary</Text>
          <TextInput style={[styles.input, { minHeight: 100 }]} value={summary} onChangeText={setSummary} placeholder="Write a brief summary of your skills and goals..." placeholderTextColor={Colors.neutral[600]} multiline textAlignVertical="top" />
          <Text style={styles.inputLabel}>Skills (comma-separated)</Text>
          <TextInput style={styles.input} value={skills} onChangeText={setSkills} placeholder="Python, SQL, Communication, ..." placeholderTextColor={Colors.neutral[600]} />
        </ScrollView>
        <View style={styles.modalFooter}>
          <NeonButton title="Save CV" onPress={handleSave} loading={saving} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl, gap: Spacing.lg },
  pageTitle: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  pageSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 4 },
  tabChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.pill, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  tabChipActive: { backgroundColor: Colors.primary[400] + '20', borderColor: Colors.primary[400] },
  tabText: { color: Colors.neutral[700], fontSize: FontSizes.xs, fontWeight: '600' },
  tabTextActive: { color: Colors.primary[400] },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.pill, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  filterChipActive: { backgroundColor: Colors.primary[400], borderColor: Colors.primary[400] },
  filterText: { color: Colors.neutral[700], fontSize: FontSizes.xs, fontWeight: '600' },
  filterTextActive: { color: '#fff' },
  tickerCard: { borderWidth: 1, borderColor: Colors.success[400] + '40' },
  tickerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.success[400] },
  tickerText: { color: Colors.success[400], fontSize: FontSizes.sm, fontWeight: '600' },
  jobCard: { gap: Spacing.xs },
  jobHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  jobIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  jobCompany: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '700' },
  jobRole: { color: Colors.primary[400], fontSize: FontSizes.sm, fontWeight: '600', marginTop: 2 },
  jobDesc: { color: Colors.neutral[700], fontSize: FontSizes.sm, lineHeight: 18 },
  jobMeta: { flexDirection: 'row', gap: Spacing.lg, flexWrap: 'wrap', marginTop: Spacing.xs },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: Colors.neutral[600], fontSize: FontSizes.xs },
  jobReqs: { color: Colors.neutral[600], fontSize: FontSizes.xs, fontStyle: 'italic' },
  applyBtn: { alignSelf: 'flex-start', marginTop: Spacing.sm, paddingVertical: 8, paddingHorizontal: 16, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20' },
  applyText: { color: Colors.primary[400], fontSize: FontSizes.sm, fontWeight: '700' },
  cvHeader: { alignItems: 'flex-start', gap: Spacing.xs },
  cvTitle: { color: Colors.neutral[950], fontSize: FontSizes.xl, fontWeight: '700' },
  cvSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm },
  cvSection: {},
  cvSectionTitle: { color: Colors.primary[400], fontSize: FontSizes.sm, fontWeight: '700', marginBottom: Spacing.xs },
  cvSectionText: { color: Colors.neutral[800], fontSize: FontSizes.sm, lineHeight: 18 },
  skillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  projectItem: { marginBottom: Spacing.sm },
  projectTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600' },
  projectDesc: { color: Colors.neutral[700], fontSize: FontSizes.xs, marginTop: 2 },
  skillGapCard: { alignItems: 'flex-start', gap: Spacing.xs },
  skillGapTitle: { color: Colors.neutral[950], fontSize: FontSizes.xl, fontWeight: '700' },
  skillGapSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm },
  statsGrid: { flexDirection: 'row', gap: Spacing.sm },
  emptyBox: { alignItems: 'center', padding: Spacing.lg },
  emptyText: { color: Colors.neutral[700], fontSize: FontSizes.sm, textAlign: 'center' },
  gapRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  gapText: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', flex: 1 },
  alumniCard: { gap: Spacing.sm },
  alumniHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  alumniAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.secondary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  alumniName: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '700' },
  alumniRole: { color: Colors.primary[400], fontSize: FontSizes.sm, marginTop: 2 },
  alumniProgramme: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  alumniStory: { color: Colors.neutral[800], fontSize: FontSizes.sm, lineHeight: 18 },
  adviceBox: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: Colors.accent[400] + '10', borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.accent[400] + '30' },
  adviceLabel: { color: Colors.accent[400], fontSize: FontSizes.xs, fontWeight: '700' },
  adviceText: { color: Colors.neutral[800], fontSize: FontSizes.xs, flex: 1 },
  alumniContact: { color: Colors.primary[400], fontSize: FontSizes.sm, fontWeight: '600', marginTop: Spacing.xs },
  heatRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1 },
  heatLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  heatLocation: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '700' },
  heatCount: { color: Colors.neutral[700], fontSize: FontSizes.xs, marginTop: 2 },
  heatRight: { alignItems: 'flex-end' },
  heatSalary: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginBottom: 4 },
  modalContainer: { flex: 1, backgroundColor: Colors.neutral[50] },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: Spacing.xxl, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  modalTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  inputLabel: { color: Colors.neutral[800], fontSize: FontSizes.sm, fontWeight: '600', marginBottom: 6, marginTop: Spacing.md },
  input: { backgroundColor: Colors.neutral[100], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.glass.border, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, color: Colors.neutral[950], fontSize: FontSizes.sm },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
});
