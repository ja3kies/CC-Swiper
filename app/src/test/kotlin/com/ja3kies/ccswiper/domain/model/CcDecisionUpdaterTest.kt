package com.klyro.ccmanager.domain.model

import org.junit.Assert.assertEquals
import org.junit.Test

class CcDecisionUpdaterTest {

    @Test
    fun `like sets like and clears dislike`() {
        val updated = CcDecisionUpdater.update(CcDecision(like = false, dislike = true), like = true)
        assertEquals(CcDecision(like = true, dislike = false, favorite = false, inBasket = false), updated)
    }

    @Test
    fun `dislike sets dislike and clears like`() {
        val updated = CcDecisionUpdater.update(CcDecision(like = true), dislike = true)
        assertEquals(CcDecision(like = false, dislike = true, favorite = false, inBasket = false), updated)
    }

    @Test
    fun `null keeps current value`() {
        val current = CcDecision(like = true, favorite = true, inBasket = true)
        val updated = CcDecisionUpdater.update(current, favorite = false)
        assertEquals(CcDecision(like = true, dislike = false, favorite = false, inBasket = true), updated)
    }

    @Test
    fun `favorite and basket are independent`() {
        val current = CcDecision()
        val updated = CcDecisionUpdater.update(current, favorite = true, inBasket = true)
        assertEquals(CcDecision(favorite = true, inBasket = true), updated)
    }
}
