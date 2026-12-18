package com.klyro.ccmanager.domain.model

/**
 * Independent user decisions for a CC entry.
 *
 * @param like right swipe (like).
 * @param dislike left swipe (dislike).
 * @param favorite dedicated favorite action.
 * @param inBasket added to the basket.
 */
data class CcDecision(
    val like: Boolean = false,
    val dislike: Boolean = false,
    val favorite: Boolean = false,
    val inBasket: Boolean = false
)
