'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useNotificationSound } from './use-notification-sound'
import { useRadixToast } from '@/components/ui/toast-provider'
import { startBackgroundInterval } from '@/lib/background-interval'
import { REMINDERS_CHANGED_EVENT, takeDueReminders } from '@/lib/due-reminders'

export interface Reminder {
  id: string
  task_id: string | null
  user_id: string
  remind_at: string
  message: string | null
  sent: boolean
  created_at: string
  task_title?: string
}

export function useReminders(userId: string | undefined) {
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [loading, setLoading] = useState(true)
  const { playSound } = useNotificationSound()
  const { showToast } = useRadixToast()
  const supabase = createClient()

  const fetchReminders = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    try {
      const { data: remindersData, error } = await supabase
        .from('reminders')
        .select(`
          id,
          task_id,
          user_id,
          remind_at,
          message,
          sent,
          created_at,
          task:task_id(title)
        `)
        .eq('user_id', userId)
        .eq('sent', false)
        .order('remind_at', { ascending: true })

      if (error) throw error

      const formattedReminders = (remindersData || []).map((reminder: any) => ({
        ...reminder,
        task_title: reminder.task?.title,
      }))

      setReminders(formattedReminders)
    } catch (error) {
      console.log('Error fetching reminders:', error)
    } finally {
      setLoading(false)
    }
  }, [userId, supabase])

  const notify = (due: Reminder[]) => {
    playSound()

    let title = 'Recordatorio'
    let body = 'Tienes un recordatorio'

    if (due.length > 1) {
      // Varios pendientes (p. ej. al abrir la app): un solo aviso
      title = `Tienes ${due.length} recordatorios vencidos`
      body = 'Revísalos en la campana de recordatorios'
    } else if (due[0].task_id) {
      title = 'Recordatorio de Tarea'
      body = due[0].message || `${due[0].task_title} - ¡Es hora de empezar!`
    } else if (due[0].message) {
      body = due[0].message
    }

    // El aviso dentro de la app se ve aunque no haya permiso de notificaciones
    showToast(title, body)

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/logo.png',
          tag: due.length > 1 ? 'tempo-reminders' : due[0].id,
        })
      } catch {
        // Chrome en Android no permite crear notificaciones así
      }
    }
  }

  const checkReminders = () => {
    const due = takeDueReminders(reminders)
    if (due.length > 0) notify(due)
  }

  const checkRemindersRef = useRef(checkReminders)
  useEffect(() => {
    checkRemindersRef.current = checkReminders
  })

  const markAsSent = useCallback(async (reminderId: string) => {
    try {
      const { error } = await supabase
        .from('reminders')
        .update({ sent: true })
        .eq('id', reminderId)

      if (error) throw error

      setReminders((prev) => prev.filter((r) => r.id !== reminderId))
    } catch (error) {
      console.log('Error marking reminder as sent:', error)
    }
  }, [supabase])

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  useEffect(() => {
    fetchReminders()
  }, [fetchReminders])

  // Sin límite de antigüedad: lo que venció con la app cerrada se avisa al abrirla
  useEffect(() => {
    return startBackgroundInterval(() => checkRemindersRef.current(), 1000)
  }, [])

  // Recargar al volver a la pestaña o al cambiar un recordatorio en el calendario,
  // por si la conexión en tiempo real no está activa o se cortó
  useEffect(() => {
    const handleVisible = () => {
      if (document.visibilityState === 'visible') fetchReminders()
    }
    document.addEventListener('visibilitychange', handleVisible)
    window.addEventListener(REMINDERS_CHANGED_EVENT, fetchReminders)
    return () => {
      document.removeEventListener('visibilitychange', handleVisible)
      window.removeEventListener(REMINDERS_CHANGED_EVENT, fetchReminders)
    }
  }, [fetchReminders])

  useEffect(() => {
    if (!userId) return

    const channelName = `reminders-${userId}-${Math.random().toString(36).substring(7)}`
    const subscription = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reminders',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchReminders()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [userId, supabase, fetchReminders])

  return {
    reminders,
    loading,
    markAsSent,
    refreshReminders: fetchReminders,
  }
}
