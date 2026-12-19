package com.klyro.ccmanager.domain.model

/**
 * Merges a partial update into the current decision.
 *
 * `like` and `dislike` are mutually exclusive: setting `like = true`
 * clears `dislike`, and setting `dislike = true` clears `like`.
 * `null` means "unchanged".
 */
object CcDecisionUpdater {
    fun update(
        current: CcDecision,
        like: Boolean? = null,
        dislike: Boolean? = null,
        favorite: Boolean? = null,
        inBasket: Boolean? = null
    ): CcDecision {
        var newLike = like ?: current.like
        var newDislike = if (like != null) (if (like) false else (dislike ?: false)) else (dislike ?: current.dislike)
        if (newDislike) newLike = false
        if (newLike) newDislike = false
        val newFavorite = favorite ?: current.favorite
        val newInBasket = inBasket ?: current.inBasket
        return CcDecision(
            like = newLike,
            dislike = newDislike,
            favorite = newFavorite,
            inBasket = newInBasket
        )
    }
}
