
export const mergeSort = (arr, key, order = "asc") => {
    if (!Array.isArray(arr) || arr.length <= 1) {
        return arr;
    }

    const mid = Math.floor(arr.length / 2);

    const left = mergeSort(arr.slice(0, mid), key, order);
    const right = mergeSort(arr.slice(mid), key, order);

    return merge(left, right, key, order);
};

const merge = (left, right, key, order) => {
    const result = [];
    let i = 0;
    let j = 0;

    const getValue = (item) => {
        const value = item[key];

        if (value === null || value === undefined || value === '') {
            return null;
        }

        // Date comparison
        if (key === "post_date" || key === "created_at" || key === "deadline") {
            const date = new Date(value).getTime();
            return Number.isNaN(date) ? null : date;
        }

        // Text comparison
        if (typeof value === "string" && isNaN(Number(value))) {
            return value.toLowerCase();
        }

        // Numeric comparison
        const number = Number(value);
        return Number.isNaN(number) ? value.toLowerCase() : number;
    };

    while (i < left.length && j < right.length) {
        const a = getValue(left[i]);
        const b = getValue(right[j]);

        // Keep missing values at the end
        if (a === null) {
            result.push(right[j++]);
        } else if (b === null) {
            result.push(left[i++]);
        } else {
            let comparison;

            if (typeof a === "string" && typeof b === "string") {
                comparison = a.localeCompare(b);
            } else {
                comparison = a - b;
            }

            if (order === "asc" ? comparison <= 0 : comparison >= 0) {
                result.push(left[i++]);
            } else {
                result.push(right[j++]);
            }
        }
    }

    return result.concat(left.slice(i), right.slice(j));
};
