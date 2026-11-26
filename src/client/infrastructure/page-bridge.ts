import { WaitReason } from '../domain/step-cursor'
import type { StepPlan } from '../domain/step-plan'
import { ToPage, type PageCallback, type ToPageMessage } from '../../shared/page-protocol'
import { Situation, type Question } from '../../shared/vocabulary'

const SITUATION_TEXTS: Readonly<Record<Situation, string>> = {
  [Situation.Any]: 'Place-toi où tu veux.',
  [Situation.OnFoot]: 'Descends du véhicule.',
  [Situation.Car]: 'Monte dans une voiture : elle arrive par omk_probe vehicle car.',
  [Situation.Bike]: 'Monte sur une moto : elle arrive par omk_probe vehicle bike.',
  [Situation.Plane]: 'Monte dans un avion : il arrive par omk_probe vehicle plane.',
}
const WAIT_TEXTS: Readonly<Record<WaitReason, string>> = {
  [WaitReason.None]: 'Prépare-toi.',
  [WaitReason.Situation]: '',
  [WaitReason.PauseMenu]: 'Ferme le menu pause.',
}

export function sendToPage(message: ToPageMessage): void {
  SendNuiMessage(JSON.stringify(message))
}

export function onPageCallback(callback: PageCallback, handler: (body: unknown) => void): void {
  RegisterNuiCallbackType(callback)
  on(`__cfx_nui:${callback}`, (body: unknown, reply: (answer: object) => void) => {
    try {
      handler(body)
    } finally {
      reply({})
    }
  })
}

export function stepMessage(question: Question, plan: StepPlan, position: string): ToPageMessage {
  return { type: ToPage.ShowStep, title: `${question.toUpperCase()} · ${plan.id} · ${position}`, instruction: plan.instruction, showField: plan.page.showField, pollGamepad: plan.page.pollGamepad }
}

export function waitingMessage(plan: StepPlan, reason: WaitReason): ToPageMessage {
  const instruction = reason === WaitReason.Situation ? SITUATION_TEXTS[plan.requires] : WAIT_TEXTS[reason]
  return { type: ToPage.ShowWaiting, title: `En attente · ${plan.id}`, instruction }
}
