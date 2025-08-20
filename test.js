function parent(){
    let a = 0;
    return function(){
        a++;
        return a;
    }
}

const obj = parent();

console.log(obj())
console.log(obj())
console.log(obj())
console.log(obj())
console.log(obj())