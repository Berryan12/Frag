import { supabase } from '../lib/supabase';
import type { Mission, MissionStatus } from '../types/mission';

export async function getMissions(userId: string): Promise<Mission[]> {
  const { data, error } = await supabase
    .from('missions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function createMission(
  userId: string,
  title: string,
  rewardPoints: number
): Promise<Mission> {
  const { data, error } = await supabase
    .from('missions')
    .insert({
      user_id: userId,
      title,
      reward_points: rewardPoints,
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateMissionStatus(
  userId: string,
  missionId: string,
  status: MissionStatus
): Promise<Mission> {
  const { data, error } = await supabase
    .from('missions')
    .update({ status })
    .eq('id', missionId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteMission(
  userId: string,
  missionId: string
): Promise<void> {
  const { error } = await supabase
    .from('missions')
    .delete()
    .eq('id', missionId)
    .eq('user_id', userId);

  if (error) throw error;
}