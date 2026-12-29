# Job portal algorithms

## Job sorting

Merge sort divides the list in half recursively, sorts each half, and merges the two ordered halves. Salary and posting date can be sorted in either direction. Equal values preserve their original order. The public Jobs page places missing values last.

The recurrence is T(n) = 2T(n/2) + O(n), giving O(n log n) time and O(n) auxiliary space.

## Content based recommendations

Each profile and vacancy is represented by a sparse vector over the same features. Skills have weight 3, education tokens 1.5, category 2, job type 1.5, and experience levels 1. Experience uses cumulative whole year levels up to 10 years. Only shared feature names contribute to the dot product.

Cosine similarity is (U · J) / (||U|| × ||J||). A zero magnitude produces a score of zero. The displayed match is the similarity multiplied by 100 and rounded. Recommendations exclude already applied jobs and are ordered by score. Additional profile features can change the magnitude and therefore the score.

## Applicant ranking

For each application, S is the fraction of required skills present. E is the ratio of stated years to required years, capped at 1. Q is 1 when a listed education requirement occurs in the applicant's education text and 0 otherwise.

With all requirements present, R = 100 × (0.70S + 0.20E + 0.10Q). Requirements without usable data are omitted from the denominator and the remaining weights are rescaled. Missing applicant data scores zero for a known requirement. If no requirements can be scored, the score is unavailable.

Companies see applicants in descending score order and can review the underlying profile and change the application status. Scores are suggestions and do not automatically select or reject anyone.
