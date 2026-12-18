package com.klyro.ccmanager.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

/** Room entity for the persisted user decisions of a CC entry. */
@Entity(tableName = "cc_decisions")
data class CcDecisionEntity(
    @PrimaryKey
    val id: String,
    val like: Boolean = false,
    val dislike: Boolean = false,
    val favorite: Boolean = false,
    val inBasket: Boolean = false
) {
    fun toDomain(): com.klyro.ccmanager.domain.model.CcDecision =
        com.klyro.ccmanager.domain.model.CcDecision(
            like = like,
            dislike = dislike,
            favorite = favorite,
            inBasket = inBasket
        )

    companion object {
        fun fromDomain(id: String, decision: com.klyro.ccmanager.domain.model.CcDecision): CcDecisionEntity =
            CcDecisionEntity(
                id = id,
                like = decision.like,
                dislike = decision.dislike,
                favorite = decision.favorite,
                inBasket = decision.inBasket
            )
    }
}
